import React, { useState, useEffect } from 'react';
import { cmsApi, Page, Module } from '../../lib/supabaseClient';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Eye, 
  ChevronUp, 
  ChevronDown,
  Save,
  X,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

export const PageManager: React.FC = () => {
  const [pages, setPages] = useState<Page[]>([]);
  const [selectedPage, setSelectedPage] = useState<Page | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPage, setEditingPage] = useState<Page | null>(null);
  const [newPageForm, setNewPageForm] = useState({ path: '', title: '' });
  const [showNewPageForm, setShowNewPageForm] = useState(false);
  const [actionStatus, setActionStatus] = useState<{
    type: 'success' | 'error' | null;
    message: string;
  }>({ type: null, message: '' });
  const [deleteConfirm, setDeleteConfirm] = useState<{
    show: boolean;
    pageId: string;
    pageName: string;
  }>({ show: false, pageId: '', pageName: '' });

  useEffect(() => {
    loadPages();
  }, []);

  const loadPages = async () => {
    try {
      setLoading(true);
      const pagesData = await cmsApi.getPages();
      setPages(pagesData);
    } catch (error) {
      console.error('Error loading pages:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPageModules = async (page: Page) => {
    try {
      const moduleIds = page.module_order || [];
      const modulesData = await cmsApi.getModulesByIds(moduleIds);
      
      // Sort modules according to module_order
      const sortedModules = moduleIds
        .map(id => modulesData.find(m => m.id === id))
        .filter(Boolean) as Module[];
      
      setModules(sortedModules);
      setSelectedPage(page);
    } catch (error) {
      console.error('Error loading page modules:', error);
    }
  };

  const handleCreatePage = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionStatus({ type: null, message: '' });
    
    try {
      const newPage = await cmsApi.createPage({
        path: newPageForm.path,
        title: newPageForm.title,
        module_order: []
      });
      setPages([...pages, newPage]);
      setNewPageForm({ path: '', title: '' });
      setShowNewPageForm(false);
      setActionStatus({ type: 'success', message: 'Page created successfully!' });
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setActionStatus({ type: null, message: '' });
      }, 3000);
    } catch (error) {
      console.error('Error creating page:', error);
      setActionStatus({ type: 'error', message: 'Error creating page. Please try again.' });
    }
  };

  const handleUpdatePage = async (page: Page) => {
    setActionStatus({ type: null, message: '' });
    
    try {
      const updatedPage = await cmsApi.updatePage(page.id, {
        path: page.path,
        title: page.title
      });
      setPages(pages.map(p => p.id === page.id ? updatedPage : p));
      setEditingPage(null);
      setActionStatus({ type: 'success', message: 'Page updated successfully!' });
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setActionStatus({ type: null, message: '' });
      }, 3000);
    } catch (error) {
      console.error('Error updating page:', error);
      setActionStatus({ type: 'error', message: 'Error updating page. Please try again.' });
    }
  };

  const handleDeletePage = async (pageId: string) => {
    try {
      await cmsApi.deletePage(pageId);
      setPages(pages.filter(p => p.id !== pageId));
      if (selectedPage?.id === pageId) {
        setSelectedPage(null);
        setModules([]);
      }
      setDeleteConfirm({ show: false, pageId: '', pageName: '' });
      setActionStatus({ type: 'success', message: 'Page deleted successfully!' });
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setActionStatus({ type: null, message: '' });
      }, 3000);
    } catch (error) {
      console.error('Error deleting page:', error);
      setActionStatus({ type: 'error', message: 'Error deleting page. Please try again.' });
      setDeleteConfirm({ show: false, pageId: '', pageName: '' });
    }
  };

  const moveModule = async (moduleIndex: number, direction: 'up' | 'down') => {
    if (!selectedPage) return;

    const newModules = [...modules];
    const targetIndex = direction === 'up' ? moduleIndex - 1 : moduleIndex + 1;

    if (targetIndex < 0 || targetIndex >= newModules.length) return;

    // Swap modules
    [newModules[moduleIndex], newModules[targetIndex]] = [newModules[targetIndex], newModules[moduleIndex]];

    // Update module_order in database
    const newModuleOrder = newModules.map(m => m.id);
    
    try {
      await cmsApi.updatePage(selectedPage.id, { module_order: newModuleOrder });
      setModules(newModules);
      
      // Update the selected page in the pages list
      setPages(pages.map(p => 
        p.id === selectedPage.id 
          ? { ...p, module_order: newModuleOrder }
          : p
      ));
    } catch (error) {
      console.error('Error updating module order:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">Loading pages...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Page Management</h1>
        <Button onClick={() => setShowNewPageForm(true)} className="flex items-center space-x-2">
          <Plus className="w-4 h-4" />
          <span>New Page</span>
        </Button>
      </div>

      {/* Action Status Messages */}
      {actionStatus.type && (
        <div className={`flex items-center space-x-2 p-4 rounded-md ${
          actionStatus.type === 'success' 
            ? 'bg-green-50 text-green-700 border border-green-200' 
            : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {actionStatus.type === 'success' ? (
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
          )}
          <span className="text-sm">{actionStatus.message}</span>
        </div>
      )}

      {/* New Page Form */}
      {showNewPageForm && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Create New Page
              <Button variant="ghost" size="sm" onClick={() => setShowNewPageForm(false)}>
                <X className="w-4 h-4" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreatePage} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Path
                </label>
                <input
                  type="text"
                  value={newPageForm.path}
                  onChange={(e) => setNewPageForm({ ...newPageForm, path: e.target.value })}
                  placeholder="/about"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={newPageForm.title}
                  onChange={(e) => setNewPageForm({ ...newPageForm, title: e.target.value })}
                  placeholder="About Us"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div className="flex space-x-2">
                <Button type="submit">Create Page</Button>
                <Button type="button" variant="outline" onClick={() => setShowNewPageForm(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pages List */}
        <Card>
          <CardHeader>
            <CardTitle>Pages</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {pages.map((page) => (
                <div
                  key={page.id}
                  className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                    selectedPage?.id === page.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => loadPageModules(page)}
                >
                  {editingPage?.id === page.id ? (
                    <div className="space-y-2" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        value={editingPage.path}
                        onChange={(e) => setEditingPage({ ...editingPage, path: e.target.value })}
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
                      />
                      <input
                        type="text"
                        value={editingPage.title}
                        onChange={(e) => setEditingPage({ ...editingPage, title: e.target.value })}
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
                      />
                      <div className="flex space-x-2">
                        <Button size="sm" onClick={() => handleUpdatePage(editingPage)}>
                          <Save className="w-3 h-3" />
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setEditingPage(null)}>
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900">{page.title}</div>
                        <div className="text-sm text-gray-500">{page.path}</div>
                      </div>
                      <div className="flex space-x-1" onClick={(e) => e.stopPropagation()}>
                        <Button size="sm" variant="ghost" onClick={() => window.open(page.path, '_blank')}>
                          <Eye className="w-3 h-3" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditingPage(page)}>
                          <Edit className="w-3 h-3" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setDeleteConfirm({
                          show: true,
                          pageId: page.id,
                          pageName: page.title
                        })}>
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Page Modules */}
        <Card>
          <CardHeader>
            <CardTitle>
              {selectedPage ? `Modules for ${selectedPage.title}` : 'Select a page to view modules'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedPage ? (
              <div className="space-y-2">
                {modules.map((module, index) => (
                  <div
                    key={module.id}
                    className="p-3 border border-gray-200 rounded-lg bg-gray-50"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900">{module.type}</div>
                        <div className="text-sm text-gray-500">
                          {module.content.title || module.content.name || 'No title'}
                        </div>
                      </div>
                      <div className="flex space-x-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => moveModule(index, 'up')}
                          disabled={index === 0}
                        >
                          <ChevronUp className="w-3 h-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => moveModule(index, 'down')}
                          disabled={index === modules.length - 1}
                        >
                          <ChevronDown className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
                {modules.length === 0 && (
                  <div className="text-center text-gray-500 py-8">
                    No modules found for this page
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center text-gray-500 py-8">
                Select a page from the left to view its modules
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm.show && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Delete Page</h3>
                <p className="text-sm text-gray-600">This action cannot be undone</p>
              </div>
            </div>
            
            <p className="text-gray-700 mb-2">
              Are you sure you want to delete the page <strong>"{deleteConfirm.pageName}"</strong>?
            </p>
            <p className="text-sm text-red-600 mb-6">
              This will also delete all modules associated with this page.
            </p>
            
            <div className="flex space-x-3 justify-end">
              <Button
                variant="outline"
                onClick={() => setDeleteConfirm({ show: false, pageId: '', pageName: '' })}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => handleDeletePage(deleteConfirm.pageId)}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                Delete Page
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};