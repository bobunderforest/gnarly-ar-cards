import { createContext, useContext } from 'react'

const CardFoundContext = createContext(false)

export const useIsCardFound = () => useContext(CardFoundContext)

export function CardFoundProvider({
  isFound,
  children,
}: {
  isFound: boolean
  children: React.ReactNode
}) {
  return <CardFoundContext value={isFound}>{children}</CardFoundContext>
}
