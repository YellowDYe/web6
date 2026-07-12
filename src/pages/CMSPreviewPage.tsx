import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { cmsApi, Page, Module } from '../shared/cms/cmsApi';
import { CMSRenderer } from '../shared/cms/CMSRenderer';

export const CMSPreviewPage: React.FC = () => {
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

      // Remove /preview prefix from path for CMS lookup
      const pagePath = location.pathname === '/preview' ? '/' : location.pathname.replace('/preview', '');

      // Get page by path
      const pageData = await cmsApi.getPageByPath(pagePath, true);

      if (!pageData) {
        setError('Página no encontrada');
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
      setError('Error al cargar el contenido de la página');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando contenido...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Página No Encontrada</h1>
          <p className="text-gray-600 mb-4">{error}</p>
          <a href="/preview" className="text-blue-600 hover:text-blue-800">
            Volver al Inicio
          </a>
        </div>
      </div>
    );
  }

  if (!page) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Página No Encontrada</h1>
          <a href="/preview" className="text-blue-600 hover:text-blue-800">
            Volver al Inicio
          </a>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Render Modules with Full Functionality */}
      {modules.length === 0 ? (
        <div className="flex items-center justify-center min-h-[80vh]">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Página Sin Contenido</h2>
            <p className="text-gray-600">
              Esta página no tiene módulos asignados. Ve al panel de administración para agregar contenido.
            </p>
          </div>
        </div>
      ) : (
        <CMSRenderer modules={modules} basePath="/preview" />
      )}
    </>
  );
};
