import React, { useState, useMemo, useCallback } from 'react';
import { GoogleGenAI } from "@google/genai";
import { allItems } from './data/items';
import { defaultUIText, defaultBosses } from './data/text';
import { ItemCategory, UIText, Boss, Language } from './types';
import SearchBar from './components/SearchBar';
import FilterBar from './components/FilterBar';
import ResultsGrid from './components/ResultsGrid';
import NavTabs from './components/NavTabs';
import BossesPage from './components/BossesPage';
import LanguageSelector from './components/LanguageSelector';

const supportedLanguages: Language[] = [
  { code: 'en', name: 'English' },
  { code: 'pt', name: 'Português' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'ja', name: '日本語' },
  { code: 'zh', name: '中文' },
];

const translateContent = async (ai: GoogleGenAI, content: any, promptInstruction: string, languageName: string, languageCode: string) => {
    const prompt = `${promptInstruction} into ${languageName} (${languageCode}). Do not translate JSON keys. Maintain the exact JSON structure. Return only the raw JSON object/array. JSON to translate: ${JSON.stringify(content)}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const translatedText = response.text;
    return JSON.parse(translatedText);
}


function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<ItemCategory | 'All'>('All');
  const [activeView, setActiveView] = useState<'items' | 'bosses'>('items');
  
  const [uiText, setUiText] = useState<UIText>(defaultUIText);
  const [bosses, setBosses] = useState<Boss[]>(defaultBosses);
  
  const [translationsCache, setTranslationsCache] = useState<{ [key: string]: { ui: UIText; bosses: Boss[] } }>({ 
    'en': { ui: defaultUIText, bosses: defaultBosses } 
  });
  
  const [currentLanguage, setCurrentLanguage] = useState('en');
  const [isTranslating, setIsTranslating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ai = useMemo(() => new GoogleGenAI({ apiKey: process.env.API_KEY }), []);

  const handleLanguageChange = useCallback(async (languageCode: string) => {
    if (languageCode === currentLanguage || isTranslating) return;

    if (translationsCache[languageCode]) {
      setUiText(translationsCache[languageCode].ui);
      setBosses(translationsCache[languageCode].bosses);
      setCurrentLanguage(languageCode);
      return;
    }

    setIsTranslating(true);
    setError(null);
    try {
      const languageName = supportedLanguages.find(l => l.code === languageCode)?.name || languageCode;
      
      const [translatedUI, translatedBosses] = await Promise.all([
        translateContent(ai, defaultUIText, "Translate the following UI text object's string values", languageName, languageCode),
        translateContent(ai, defaultBosses, "Translate the following array of boss objects' string values ('name', 'region', 'location', 'coordinates', 'description'). Do not translate the 'imageUrl' field.", languageName, languageCode)
      ]);
      
      const newTranslation = { ui: translatedUI as UIText, bosses: translatedBosses as Boss[] };

      setTranslationsCache(prev => ({ ...prev, [languageCode]: newTranslation }));
      setUiText(newTranslation.ui);
      setBosses(newTranslation.bosses);
      setCurrentLanguage(languageCode);

    } catch (err) {
      console.error("Translation failed:", err);
      setError("Failed to translate content. Please try again.");
    } finally {
      setIsTranslating(false);
    }
  }, [currentLanguage, isTranslating, translationsCache, ai]);


  const filteredItems = useMemo(() => {
    let items = allItems;

    if (activeCategory !== 'All') {
      items = items.filter(item => item.category === activeCategory);
    }

    if (searchQuery.trim() !== '') {
      items = items.filter(item =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    return items;
  }, [searchQuery, activeCategory]);
  
  const resultsFoundText = useMemo(() => {
    if(!uiText.search.resultsFound) return '';
    return uiText.search.resultsFound.replace('{count}', filteredItems.length.toLocaleString());
  }, [uiText.search.resultsFound, filteredItems.length]);

  return (
    <div className="min-h-screen bg-black text-zinc-300 antialiased">
      <div 
        className="absolute top-0 left-0 w-full h-full bg-cover bg-center opacity-25" 
        style={{backgroundImage: `url('https://i.imgur.com/4Pwh3tf.jpeg')`}}>
      </div>
       <LanguageSelector
          currentLanguage={currentLanguage}
          onLanguageChange={handleLanguageChange}
          isTranslating={isTranslating}
        />
      <main className="relative z-10 container mx-auto px-4 py-8 md:py-16">
        <header className="text-center mb-8">
          <h1 className="text-5xl md:text-7xl font-bold text-red-500 tracking-wider [text-shadow:0_0_10px_#ef4444]">
            {uiText.app.title}
          </h1>
          <p className="text-xl text-zinc-400 mt-2 font-light tracking-widest uppercase">{uiText.app.subtitle}</p>
        </header>
        
        {error && <div className="text-center my-4 bg-red-900/50 border border-red-500 text-red-300 p-3 rounded-md">{error}</div>}

        <div className="max-w-4xl mx-auto">
          <NavTabs 
            activeView={activeView} 
            setActiveView={setActiveView} 
            labels={uiText.nav}
          />

          {activeView === 'items' ? (
            <>
              <SearchBar 
                query={searchQuery} 
                setQuery={setSearchQuery} 
                placeholder={uiText.search.placeholder}
              />
              <FilterBar 
                activeCategory={activeCategory} 
                setActiveCategory={setActiveCategory}
                labels={uiText.filters}
              />
              <div className="mt-8 text-right text-zinc-400">
                <p>{resultsFoundText}</p>
              </div>
              <ResultsGrid 
                items={filteredItems} 
                notFoundText={uiText.results}
              />
            </>
          ) : (
            <BossesPage 
              title={uiText.bossesPage.title}
              subtitle={uiText.bossesPage.subtitle}
              bosses={bosses}
            />
          )}
        </div>
      </main>
    </div>
  );
}

export default App;