import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { cmsApi, Page, Module } from '../lib/supabaseClient';
import { MainMenu } from '../sections/MainMenu/MainMenu';
import { MainHero } from '../sections/MainHero/MainHero';
import { MultiCardFeature } from '../sections/MultiCardFeature/MultiCardFeature';
import { StepsFeature } from '../sections/StepsFeature/StepsFeature';
import { FeatureFullImage } from '../sections/FeatureFullImage/FeatureFullImage';
import { FeatureSquareImage } from '../sections/FeatureSquareImage/FeatureSquareImage';
import { FeaturePillImage } from '../sections/FeaturePillImage/FeaturePillImage';
import { Footer } from '../sections/Footer/Footer';
import { Gallery } from '../sections/Gallery/Gallery';
import { StructuredGallery } from '../sections/StructuredGallery/StructuredGallery';

export const HomePage: React.FC = () => {
  const location = useLocation();
  const [page, setPage] = useState<Page | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadPageContent();
  }, [location.pathname]);

  const loadPageContent = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Get page by path
      const pageData = await cmsApi.getPageByPath(location.pathname);
      
      if (!pageData) {
        setError('Page not found');
        return;
      }
      
      setPage(pageData);
      
      // Get modules for this page
      const moduleIds = pageData.module_order || [];
      if (moduleIds.length > 0) {
        const modulesData = await cmsApi.getModulesByIds(moduleIds);
        
        // Sort modules according to module_order
        const sortedModules = moduleIds
          .map(id => modulesData.find(m => m.id === id))
          .filter(Boolean) as Module[];
        
        setModules(sortedModules);
      } else {
        setModules([]);
      }
    } catch (error) {
      console.error('Error loading page content:', error);
      setError('Error loading page content');
    } finally {
      setLoading(false);
    }
  };

  const renderModule = (module: Module) => {
    const { type, content } = module;
    
    // Override MainMenu navigation items to remove "Planes" button
    if (type === 'MainMenu') {
      const updatedContent = {
        ...content,
        navigationItems: [
          { label: "Inicio", href: "/", active: true },
          { label: "Proteinas", href: "/proteinas", active: false },
          { label: "Nosotros", href: "/about", active: false },
          { label: "FAQ", href: "/faq", active: false },
          { label: "Contact", href: "/contact", active: false },
        ]
      };
      return <MainMenu key={module.id} {...updatedContent} />;
    }
    
    switch (type) {
      case 'MainHero':
        return <MainHero key={module.id} {...content} />;
      case 'MultiCardFeature':
        return <MultiCardFeature key={module.id} {...content} />;
      case 'StepsFeature':
        return <StepsFeature key={module.id} {...content} />;
      case 'FeatureFullImage':
        return <FeatureFullImage key={module.id} {...content} />;
      case 'FeatureSquareImage':
        return <FeatureSquareImage key={module.id} {...content} />;
      case 'FeaturePillImage':
        return <FeaturePillImage key={module.id} {...content} />;
      case 'Footer':
        return <Footer key={module.id} {...content} />;
      case 'Gallery':
        return <Gallery key={module.id} {...content} />;
      case 'StructuredGallery':
        return <StructuredGallery key={module.id} {...content} />;
      default:
        console.warn(`Unknown module type: ${type}`);
        return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading page content...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Page Not Found</h1>
          <p className="text-gray-600 mb-4">{error}</p>
          <a href="/" className="text-blue-600 hover:text-blue-800">
            Return to Home
          </a>
        </div>
      </div>
    );
  }

  if (!page) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Page Not Found</h1>
          <a href="/" className="text-blue-600 hover:text-blue-800">
            Return to Home
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white">
      {modules.map((module, index) => (
        <React.Fragment key={module.id}>
          {renderModule(module)}
          {/* Add spacing between modules, except for MainMenu and Footer */}
          {index < modules.length - 1 && 
           module.type !== 'MainMenu' && 
           modules[index + 1]?.type !== 'Footer' && (
            <div style={{ height: '5px' }}></div>
          )}
          {/* Special spacing after MainMenu */}
          {module.type === 'MainMenu' && index < modules.length - 1 && (
            <div style={{ height: '10px' }}></div>
          )}
        </React.Fragment>
      ))}
    </div>
  );
};