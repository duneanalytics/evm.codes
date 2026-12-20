import React from 'react'

import cn from 'classnames'
import Link from 'next/link'

// The mark identifying an empty table cell, in order to avoid applying styles
const EMPTY_MARK = '*'

type Props = {
  children?: React.ReactNode
}

type LinkProps = {
  href?: string
} & Props

export const H1: React.FC<Props> = ({ children }) => (
  <h1 className="text-lg font-semibold my-4">{children}</h1>
)

export const H2: React.FC<Props> = ({ children }) => (
  <h2 className="text-base font-semibold my-4">{children}</h2>
)

export const H3: React.FC<Props> = ({ children }) => (
  <h2 className="text-sm font-medium my-3">{children}</h2>
)

export const P: React.FC<Props> = ({ children }) => (
  <p className="leading-5 mb-4">{children}</p>
)

export const UL: React.FC<Props> = ({ children }) => (
  <ul className="list-disc mb-2">{children}</ul>
)

export const OL: React.FC<Props> = ({ children }) => (
  <ol className="list-decimal mb-4">{children}</ol>
)

// Replaces the number of the list item it starts, as in `n + 1.` or `⋮`
export const StackLabel: React.FC<{ label: string }> = () => null

export const LI: React.FC<Props> = ({ children }) => {
  const items = React.Children.toArray(children).filter(
    (child) => typeof child !== 'string' || child.trim() !== '',
  )
  const [first, ...rest] = items
  if (
    React.isValidElement<{ label: string }>(first) &&
    first.type === StackLabel
  ) {
    return (
      // A zero-width box that overflows left, like a list number; not
      // positioned, so it stays under the sticky table header
      <li className="ml-6 list-none flex">
        <span className="w-0 flex justify-end">
          <span className="pr-1 whitespace-nowrap">{first.props.label}</span>
        </span>
        <span>{rest.length > 0 ? rest : '\u00a0'}</span>
      </li>
    )
  }
  return <li className="ml-6">{children}</li>
}

export const Table: React.FC<Props> = ({ children }) => (
  <table className="table-auto mb-4">{children}</table>
)

export const TH: React.FC<Props> = ({ children }) => {
  return (
    <th
      className={cn(
        'py-1 px-2 border-indigo-200 dark:border-black-400 text-gray-800 dark:text-gray-400 text-tiny font-medium break-all',
        {
          border: children !== EMPTY_MARK,
        },
      )}
    >
      {children !== EMPTY_MARK && children}
    </th>
  )
}

export const TD: React.FC<Props> = ({ children }) => (
  <td
    className={cn(
      'py-1 px-2 border-indigo-200 dark:border-black-400 text-tiny font-normal break-all',
      {
        border: children !== EMPTY_MARK,
      },
    )}
  >
    {children !== EMPTY_MARK && children}
  </td>
)

export const A: React.FC<LinkProps> = ({ children, href }) => (
  <Link href={href as string} scroll={false} className="underline">
    {children}
  </Link>
)

export const Pre: React.FC<Props> = ({ children }) => (
  <div>
    <pre className="text-tiny inline-block whitespace-pre-wrap p-5 mb-4 bg-indigo-100 dark:bg-gray-800 rounded">
      {children}
    </pre>
  </div>
)
