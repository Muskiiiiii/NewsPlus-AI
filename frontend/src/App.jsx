import { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { useDebounce } from './hooks/useDebounce.js';
import { Header } from './components/Header.jsx';
import { Sidebar } from './components/Sidebar.jsx';
import { RecommendationsPanel } from './components/RecommendationsPanel.jsx';
import { ReadingModal } from './components/ReadingModal.jsx';
import { ToastContainer } from './components/ToastContainer.jsx';
import { DiscoverPage } from './pages/DiscoverPage.jsx';
import { ForYouPage } from './pages/ForYouPage.jsx';
import { BookmarksPage } from './pages/BookmarksPage.jsx';
import { HistoryPage } from './pages/HistoryPage.jsx';

function DashboardShell() {
  const { bookmarks, history, storageMode } = useApp();

  const [activeTab, setActiveTab] = useState('discover');
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [feedMeta, setFeedMeta] = useState({ isDemoData: false, notice: null });

  const debouncedSearch = useDebounce(searchQuery, 350);

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    if (activeTab !== 'discover') {
      setActiveTab('discover');
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onClearSearch={() => setSearchQuery('')}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        isDemoNews={Boolean(feedMeta.isDemoData)}
        storageMode={storageMode}
      />

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 gap-6 px-4 py-5 sm:px-6">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          bookmarkCount={bookmarks.length}
          historyCount={history.length}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <main className="min-w-0 flex-1">
          {activeTab === 'discover' && (
            <DiscoverPage
              activeCategory={activeCategory}
              onSelectCategory={setActiveCategory}
              debouncedSearch={debouncedSearch}
              onOpenArticle={setSelectedArticle}
              onFeedMetaChange={setFeedMeta}
            />
          )}

          {activeTab === 'for-you' && (
            <ForYouPage onOpenArticle={setSelectedArticle} />
          )}

          {activeTab === 'bookmarks' && (
            <BookmarksPage
              onOpenArticle={setSelectedArticle}
              onExploreDiscover={() => setActiveTab('discover')}
            />
          )}

          {activeTab === 'history' && (
            <HistoryPage
              onOpenArticle={setSelectedArticle}
              onExploreDiscover={() => setActiveTab('discover')}
            />
          )}
        </main>

        <RecommendationsPanel
          onOpenArticle={setSelectedArticle}
          onNavigate={setActiveTab}
        />
      </div>

      <ReadingModal
        article={selectedArticle}
        onClose={() => setSelectedArticle(null)}
      />

      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppProvider>
        <DashboardShell />
      </AppProvider>
    </ThemeProvider>
  );
}
