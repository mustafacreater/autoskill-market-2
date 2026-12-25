import { constructionContent } from './placeholder';

interface DashboardSectionPageProps {
  section: string;
  role: string;
}

export function DashboardSectionPage({ section, role }: DashboardSectionPageProps) {
  return constructionContent(`${role} dashboard — ${section}`);
}
