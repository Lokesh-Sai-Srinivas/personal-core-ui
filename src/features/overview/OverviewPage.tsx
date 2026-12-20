import { PageContainer } from '../../components/layout/PageContainer.tsx'

export function OverviewPage() {
  return (
    <PageContainer title="Overview" description="A private home for the information that makes up your professional story.">
      <div className="welcome-card">
        <div className="welcome-mark" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M24 5 42 14v20L24 43 6 34V14L24 5Z" /><path d="m17 24 5 5 10-11" /></svg></div>
        <div><h2>Your Personal Core</h2><p>Use the navigation to explore and manage your personal data in one considered, private workspace.</p></div>
      </div>
    </PageContainer>
  )
}
