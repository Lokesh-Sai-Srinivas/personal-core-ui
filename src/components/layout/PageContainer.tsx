import type { ReactNode } from 'react'

interface PageContainerProps {
  title: string
  description: string
  children?: ReactNode
}

export function PageContainer({ title, description, children }: PageContainerProps) {
  return (
    <section className="page-container" aria-labelledby="page-title">
      <div className="page-heading">
        <div className="eyebrow">PERSONAL CORE</div>
        <h1 id="page-title">{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </section>
  )
}
