import { createBrowserRouter } from 'react-router-dom'
import { AppShell } from '../components/layout/AppShell.tsx'
import { OverviewPage } from '../features/overview/OverviewPage.tsx'
import { SectionPage } from '../features/sections/SectionPage.tsx'
import { CATEGORY_DEFINITIONS } from '../features/sections/categoryConfig.ts'

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { index: true, element: <OverviewPage /> },
      ...CATEGORY_DEFINITIONS.map((category) => ({
        path: category.route,
        element: <SectionPage category={category.key} />,
      })),
      { path: '*', element: <SectionPage title="Page not found" description="The page you’re looking for doesn’t exist or may have moved." /> },
    ],
  },
])
