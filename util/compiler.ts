import {
  decodeEIP8024PairImmediate,
  decodeEIP8024SingleImmediate,
  encodeEIP8024PairImmediate,
  encodeEIP8024SingleImmediate,
} from '@ethereumjs/evm'
import BN from 'bn.js'
import { IInstruction, IReferenceItem } from 'types'

// Version here: https://github.com/ethereum/solc-bin/blob/gh-pages/bin/list.txt
export const compilerVersion = `soljson-v0.8.31+commit.fd3a2265`

/**
 * Gets target EVM version from a hardfork name
 *
 * @param forkName The String harffork name
 * @returns The String matching target EVM version
 * @see https://docs.soliditylang.org/en/v0.8.15/using-the-compiler.html#target-options
 */
export const getTargetEvmVersion = (forkName: string | undefined) => {
  if (forkName === 'dao') {
    return 'homestead'
  }
  if (forkName === 'muirGlacier') {
    return 'berlin'
  }
  // solc doesn't support Amsterdam yet
  if (forkName === 'amsterdam') {
    return 'osaka'
  }
  if (
    forkName &&
    ['arrowGlacier', 'grayGlacier', 'merge', 'shanghai', 'cancun'].includes(
      forkName,
    )
  ) {
    return 'london'
  }
  return forkName
}

function toHexString(number: string, byteSize: number): string {
  let parsedNumber = null

  if (number.startsWith('0x') || number.startsWith('0X')) {
    if (!/^(0x|0X)[0-9a-fA-F]+$/.test(number)) {
      throw new Error('Not a valid hexadecimal number: ' + number)
    }

    parsedNumber = new BN(number.substring(2), 'hex')
  } else {
    if (!/^[0-9]+$/.test(number)) {
      throw new Error('Not a valid decimal number: ' + number)
    }

    parsedNumber = new BN(number)
  }

  if (parsedNumber.byteLength() > byteSize) {
    throw new Error('Value is too big for ' + byteSize + ' byte(s): ' + number)
  }

  return parsedNumber.toString('hex', byteSize * 2)
}

// Assembles the operands of DUPN, SWAPN and EXCHANGE (EIP-8024) into their immediate byte
const assembleEIP8024 = (parts: string[]): string | undefined => {
  if (!['DUPN', 'SWAPN', 'EXCHANGE'].includes(parts[0])) {
    return undefined
  }
  const operands = parts.slice(1).map((part) => {
    if (!/^[0-9]+$/.test(part)) {
      throw new Error(`Expect ${parts[0]} operands to be decimal numbers`)
    }
    return parseInt(part, 10)
  })
  if (parts[0] === 'DUPN' || parts[0] === 'SWAPN') {
    if (operands.length !== 1) {
      throw new Error(`Expect ${parts[0]} followed by one number, like DUPN 17`)
    }
    return encodeEIP8024SingleImmediate(operands[0])
      .toString(16)
      .padStart(2, '0')
  }
  if (operands.length !== 2) {
    throw new Error(
      'Expect EXCHANGE followed by two numbers, like EXCHANGE 2 3',
    )
  }
  return encodeEIP8024PairImmediate(operands[0], operands[1])
    .toString(16)
    .padStart(2, '0')
}

// Disassembles the immediate byte of DUPN, SWAPN and EXCHANGE (EIP-8024)
const disassembleEIP8024 = (name: string, immediate: string) => {
  // A missing immediate at the end of the code reads as 0
  const byte = parseInt(immediate || '00', 16)
  if (name === 'EXCHANGE') {
    return decodeEIP8024PairImmediate(byte).join(' ')
  }
  return decodeEIP8024SingleImmediate(byte).toString()
}

/**
 * Gets bytecode from mnemonic
 *
 * @param code The string code
 * @param opcodes The IReferenceItem array of opcodes
 * @returns The string bytecode
 */
export const getBytecodeFromMnemonic = (
  code: string,
  opcodes: IReferenceItem[],
) => {
  let bytecode = ''
  const lines = code.split('\n')

  // eslint-disable-next-line @typescript-eslint/prefer-for-of
  for (let i = 0; i < lines.length; ++i) {
    const line = lines[i]
      .replace(/\/\/.*/, '')
      .trim()
      .toUpperCase()

    if (line.length === 0) {
      continue
    }

    const parts = line.split(/\s+/)
    const code = opcodes.find((opcode: IReferenceItem) => {
      return opcode.name === parts[0]
    })
    const eip8024Immediate = code ? assembleEIP8024(parts) : undefined

    if (code && eip8024Immediate !== undefined) {
      bytecode += code.opcodeOrAddress + eip8024Immediate
    } else if (parts[0] !== 'PUSH0' && parts[0].startsWith('PUSH')) {
      if (parts.length !== 2) {
        throw new Error('Expect PUSH instruction followed by a number: ' + line)
      }

      if (typeof code === 'undefined') {
        throw new Error('Unknown mnemonic: ' + parts[0])
      }

      const number = parseInt(parts[0].substring(4))
      bytecode += code.opcodeOrAddress + toHexString(parts[1], number)
    } else {
      const code = opcodes.find((opcode: IReferenceItem) => {
        return opcode.name === line
      })
      if (typeof code === 'undefined') {
        throw new Error('Unknown mnemonic: ' + line)
      }

      bytecode += code.opcodeOrAddress
    }
  }

  return bytecode
}

/**
 * Gets mnemonic from instructions
 * @param instructions The IInstruction array of current instructions
 * @param opcodes The IReferenceItem array of opcodes
 * @returns the mnemonic code
 */
export const getMnemonicFromBytecode = (
  instructions: IInstruction[],
  opcodes: IReferenceItem[],
): string => {
  if (instructions.length === 0) {
    return ''
  }

  const opcodeMap: Record<string, string> = {}
  opcodes.forEach((c) => {
    opcodeMap[c.name as string] = c.opcodeOrAddress
  })

  return instructions
    .map((i) => `${opcodeMap[i.name]}${i.value || ''}`)
    .join('')
}

/**
 * Get the editable bytecode lines from the instructions
 * @param instructions The IInstruction array of current instructions
 * @returns the editable bytecode lines
 */
export const getBytecodeLinesFromInstructions = (
  instructions: IInstruction[],
): string => {
  if (instructions.length === 0) {
    return ''
  }

  return instructions
    .map((i) => {
      if (['DUPN', 'SWAPN', 'EXCHANGE'].includes(i.name)) {
        return `${i.name} ${disassembleEIP8024(i.name, i.value || '')}`
      }
      return `${i.name}${i.value ? ' 0x' + i.value : ''}`
    })
    .join('\n')
}
