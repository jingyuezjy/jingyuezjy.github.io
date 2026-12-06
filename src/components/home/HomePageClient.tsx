'use client';

import Profile from '@/components/home/Profile';
import About from '@/components/home/About';
import WorkshopAnnouncement from '@/components/home/WorkshopAnnouncement';
import SelectedPublications from '@/components/home/SelectedPublications';
import OngoingProjects from '@/components/home/OngoingProjects';
import News, { NewsItem } from '@/components/home/News';
import PublicationsList from '@/components/publications/PublicationsList';
import TextPage from '@/components/pages/TextPage';
import CardPage from '@/components/pages/CardPage';
import TeachingList from '@/components/home/TeachingList';
import type { SiteConfig } from '@/lib/config';
import { Publication } from '@/types/publication';
import { CardPageConfig, PublicationPageConfig, TextPageConfig } from '@/types/page';
import { useLocaleStore } from '@/lib/stores/localeStore';

export interface SectionConfig {
  id: string;
  type: 'markdown' | 'publications' | 'projects' | 'list' | 'announcement';
  title?: string;
  workshop_title?: string;
  credits?: string;
  source?: string;
  filter?: string;
  limit?: number;
  content?: string;
  publications?: Publication[];
  items?: NewsItem[];
}

type PageData =
  | { type: 'about'; id: string; sections: SectionConfig[] }
  | { type: 'publication'; id: string; config: PublicationPageConfig; publications: Publication[] }
  | { type: 'text'; id: string; config: TextPageConfig; content: string }
  | { type: 'card'; id: string; config: CardPageConfig };

export interface HomePageLocaleData {
  author: SiteConfig['author'];
  social: SiteConfig['social'];
  features: SiteConfig['features'];
  enableOnePageMode?: boolean;
  researchInterests?: string[];
  pagesToShow: PageData[];
}

interface HomePageClientProps {
  dataByLocale: Record<string, HomePageLocaleData>;
  defaultLocale: string;
}

export default function HomePageClient({ dataByLocale, defaultLocale }: HomePageClientProps) {
  const locale = useLocaleStore((state) => state.locale);
  const fallback = dataByLocale[defaultLocale] || Object.values(dataByLocale)[0];
  const data = dataByLocale[locale] || fallback;

  if (!data) {
    return null;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 bg-background min-h-screen">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-1">
          <Profile
            author={data.author}
            social={data.social}
            features={data.features}
            researchInterests={data.researchInterests}
          />
        </div>

        <div className="lg:col-span-2 space-y-8">
          {data.pagesToShow.map((page) => (
            <section
              key={page.id}
              id={page.id}
              className={`scroll-mt-28 space-y-8 ${page.id === 'teaching' ? 'min-h-[calc(100svh-8rem)]' : ''}`}
            >
              {page.type === 'about' && page.sections.map((section: SectionConfig) => {
                switch (section.type) {
                  case 'announcement':
                    return <WorkshopAnnouncement key={section.id} section={section} />;
                  case 'markdown':
                    return (
                      <About
                        key={section.id}
                        content={section.content || ''}
                        title={section.title}
                      />
                    );
                  case 'publications':
                    return (
                      <SelectedPublications
                        key={section.id}
                        id={section.id}
                        publications={section.publications || []}
                        title={section.title}
                        projectsContent={section.content}
                        showViewAll={!data.enableOnePageMode}
                        enableOnePageMode={data.enableOnePageMode}
                      />
                    );
                  case 'projects':
                    return (
                      <OngoingProjects
                        key={section.id}
                        content={section.content || ''}
                        title={section.title}
                      />
                    );
                  case 'list':
                    return (
                      <News
                        key={section.id}
                        items={section.items || []}
                        title={section.title}
                      />
                    );
                  default:
                    return null;
                }
              })}
              {page.type === 'publication' && (
                <PublicationsList
                  config={page.config}
                  publications={page.publications}
                  embedded={true}
                />
              )}
              {page.type === 'text' && (
                <TextPage
                  config={page.config}
                  content={page.content}
                  embedded={true}
                />
              )}
              {page.type === 'card' && (
                page.id === 'teaching' ? (
                  <TeachingList config={page.config} />
                ) : (
                  <CardPage config={page.config} embedded={true} />
                )
              )}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
