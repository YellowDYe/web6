import React, { useState, useEffect } from 'react';
import { cmsApi, Page, Module, Media } from '../../lib/supabaseClient';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Save, Plus, Trash2, Image, X, CheckCircle, AlertCircle } from 'lucide-react';

export const ModuleEditor: React.FC = () => {
  const [pages, setPages] = useState<Page[]>([]);
  const [selectedPage, setSelectedPage] = useState<Page | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [selectedModule, setSelectedModule] = useState<Module | null>(null);
  const [editingContent, setEditingContent] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<{
    type: 'success' | 'error' | null;
    message: string;
  }>({ type: null, message: '' });
  const [deleteConfirm, setDeleteConfirm] = useState<{
    show: boolean;
    moduleId: string;
    moduleName: string;
  }>({ show: false, moduleId: '', moduleName: '' });
  const [media, setMedia] = useState<Media[]>([]);
  const [showMediaSelector, setShowMediaSelector] = useState<{
    show: boolean;
    key: string;
    index?: number;
    field?: string;
  }>({ show: false, key: '' });

  const moduleTypes = [
    'MainMenu',
    'MainHero',
    'MultiCardFeature',
    'StepsFeature',
    'FeatureFullImage',
    'FeatureSquareImage',
    'FeaturePillImage',
    'Gallery',
    'StructuredGallery',
    'Footer'
  ];

  useEffect(() => {
    loadPages();
    loadMedia();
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

  const loadMedia = async () => {
    try {
      const mediaData = await cmsApi.getMedia();
      setMedia(mediaData);
    } catch (error) {
      console.error('Error loading media:', error);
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
      setSelectedModule(null);
      setEditingContent({});
    } catch (error) {
      console.error('Error loading page modules:', error);
    }
  };

  const selectModule = (module: Module) => {
    setSelectedModule(module);
    setEditingContent(module.content || {});
  };

  const handleContentChange = (key: string, value: any) => {
    setEditingContent(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleNestedContentChange = (parentKey: string, childKey: string, value: any) => {
    setEditingContent(prev => ({
      ...prev,
      [parentKey]: {
        ...prev[parentKey],
        [childKey]: value
      }
    }));
  };

  const handleArrayContentChange = (key: string, index: number, field: string, value: any) => {
    setEditingContent(prev => {
      const array = [...(prev[key] || [])];
      array[index] = {
        ...array[index],
        [field]: value
      };
      return {
        ...prev,
        [key]: array
      };
    });
  };

  const addArrayItem = (key: string, defaultItem: any) => {
    setEditingContent(prev => {
      const array = [...(prev[key] || [])];
      array.push(defaultItem);
      return {
        ...prev,
        [key]: array
      };
    });
  };

  const removeArrayItem = (key: string, index: number) => {
    setEditingContent(prev => {
      const array = [...(prev[key] || [])];
      array.splice(index, 1);
      return {
        ...prev,
        [key]: array
      };
    });
  };
  const selectMedia = (mediaUrl: string) => {
    const { key, index, field } = showMediaSelector;
    
    if (typeof index === 'number' && field) {
      // Handle array item field (like card images)
      handleArrayContentChange(key, index, field, mediaUrl);
    } else {
      // Handle regular field
      handleContentChange(key, mediaUrl);
    }
    
    setShowMediaSelector({ show: false, key: '' });
  };

  const saveModule = async () => {
    if (!selectedModule) return;

    setSaveStatus({ type: null, message: '' });

    try {
      const updatedModule = await cmsApi.updateModule(selectedModule.id, {
        content: editingContent
      });
      
      setModules(modules.map(m => m.id === selectedModule.id ? updatedModule : m));
      setSelectedModule(updatedModule);
      setSaveStatus({ type: 'success', message: 'Module saved successfully!' });
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSaveStatus({ type: null, message: '' });
      }, 3000);
    } catch (error) {
      console.error('Error saving module:', error);
      setSaveStatus({ type: 'error', message: 'Error saving module. Please try again.' });
    }
  };

  const addModule = async (type: string) => {
    if (!selectedPage) return;

    try {
      const newModule = await cmsApi.createModule({
        page_id: selectedPage.id,
        type,
        content: {}
      });

      // Update page module_order
      const newModuleOrder = [...(selectedPage.module_order || []), newModule.id];
      await cmsApi.updatePage(selectedPage.id, { module_order: newModuleOrder });

      // Reload modules
      const updatedPage = { ...selectedPage, module_order: newModuleOrder };
      setSelectedPage(updatedPage);
      loadPageModules(updatedPage);
    } catch (error) {
      console.error('Error adding module:', error);
    }
  };

  const deleteModule = async (moduleId: string) => {
    if (!selectedPage) return;

    try {
      await cmsApi.deleteModule(moduleId);

      // Update page module_order
      const newModuleOrder = selectedPage.module_order.filter(id => id !== moduleId);
      await cmsApi.updatePage(selectedPage.id, { module_order: newModuleOrder });

      // Reload modules
      const updatedPage = { ...selectedPage, module_order: newModuleOrder };
      setSelectedPage(updatedPage);
      loadPageModules(updatedPage);
      
      if (selectedModule?.id === moduleId) {
        setSelectedModule(null);
        setEditingContent({});
      }
      
      setDeleteConfirm({ show: false, moduleId: '', moduleName: '' });
      setSaveStatus({ type: 'success', message: 'Module deleted successfully!' });
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSaveStatus({ type: null, message: '' });
      }, 3000);
    } catch (error) {
      console.error('Error deleting module:', error);
      setSaveStatus({ type: 'error', message: 'Error deleting module. Please try again.' });
      setDeleteConfirm({ show: false, moduleId: '', moduleName: '' });
    }
  };

  const renderContentEditor = () => {
    if (!selectedModule) return null;

    const renderField = (key: string, value: any, parentKey?: string) => {
      if (typeof value === 'string') {
        return (
          <div key={key} className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              {key.charAt(0).toUpperCase() + key.slice(1)}
            </label>
            {key.toLowerCase().includes('image') ? (
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={value}
                    onChange={(e) => parentKey 
                      ? handleNestedContentChange(parentKey, key, e.target.value)
                      : handleContentChange(key, e.target.value)
                    }
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Image URL"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowMediaSelector({
                      show: true,
                      key: parentKey ? `${parentKey}.${key}` : key
                    })}
                  >
                    <Image className="w-4 h-4" />
                  </Button>
                </div>
                {value && (
                  <img
                    src={value}
                    alt="Preview"
                    className="w-24 h-24 object-cover rounded border"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                )}
              </div>
            ) : key.includes('description') || key.includes('content') ? (
              <textarea
                value={value}
                onChange={(e) => parentKey 
                  ? handleNestedContentChange(parentKey, key, e.target.value)
                  : handleContentChange(key, e.target.value)
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={3}
              />
            ) : (
              <input
                type="text"
                value={value}
                onChange={(e) => parentKey 
                  ? handleNestedContentChange(parentKey, key, e.target.value)
                  : handleContentChange(key, e.target.value)
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            )}
          </div>
        );
      }

      if (typeof value === 'boolean') {
        return (
          <div key={key} className="space-y-2">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={value}
                onChange={(e) => parentKey 
                  ? handleNestedContentChange(parentKey, key, e.target.checked)
                  : handleContentChange(key, e.target.checked)
                }
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">
                {key.charAt(0).toUpperCase() + key.slice(1)}
              </span>
            </label>
          </div>
        );
      }

      if (Array.isArray(value)) {
        return (
          <div key={key} className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              {key.charAt(0).toUpperCase() + key.slice(1)}
            </label>
            <div className="space-y-3 border border-gray-200 rounded-md p-3">
              <div className="flex justify-between items-center mb-3">
                <span className="text-sm text-gray-600">Items ({value.length})</span>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    // Create default item based on the key
                    let defaultItem;
                    if (key === 'navigationItems') {
                      defaultItem = { label: 'New Page', href: '/new-page', active: false };
                    } else if (key === 'cards') {
                      defaultItem = { 
                        id: `item-${Date.now()}`, 
                        title: 'New Card', 
                        description: 'Card description', 
                        backgroundColor: 'bg-white',
                        buttonText: 'Button'
                      };
                    } else if (key === 'steps') {
                      defaultItem = { 
                        id: `step-${Date.now()}`, 
                        number: (value.length + 1).toString(), 
                        title: 'New Step', 
                        description: 'Step description' 
                      };
                    } else if (key === 'benefits') {
                      defaultItem = { 
                        id: `benefit-${Date.now()}`, 
                        title: 'New Benefit', 
                        description: 'Benefit description',
                        highlighted: false
                      };
                    } else if (key === 'items') {
                      defaultItem = { 
                        id: `item-${Date.now()}`, 
                        title: 'New Item', 
                        description: 'Item description',
                        imageUrl: '',
                        imageAlt: 'New item image',
                        category: ''
                      };
                    } else if (key === 'images') {
                      defaultItem = { 
                        id: `image-${Date.now()}`, 
                        imageUrl: '', 
                        imageAlt: 'New image',
                        description: 'Image description',
                        order: value.length
                      };
                    } else {
                      defaultItem = { id: `item-${Date.now()}`, name: 'New Item' };
                    }
                    addArrayItem(key, defaultItem);
                  }}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  <Plus className="w-3 h-3 mr-1" />
                  Add Item
                </Button>
              </div>
              {value.map((item, index) => (
                <div key={index} className="space-y-2 p-3 bg-gray-50 rounded">
                  <div className="flex justify-between items-center mb-2">
                    <div className="text-sm font-medium text-gray-600">Item {index + 1}</div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => removeArrayItem(key, index)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                  {typeof item === 'object' && item !== null ? (
                    Object.entries(item).map(([itemKey, itemValue]) => (
                      <div key={itemKey}>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          {itemKey}
                        </label>
                        {itemKey.toLowerCase().includes('image') ? (
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                              <input
                                type="text"
                                value={String(itemValue)}
                                onChange={(e) => handleArrayContentChange(key, index, itemKey, e.target.value)}
                                className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded"
                                placeholder="Image URL"
                              />
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => setShowMediaSelector({
                                  show: true,
                                  key,
                                  index,
                                  field: itemKey
                                })}
                              >
                                <Image className="w-3 h-3" />
                              </Button>
                            </div>
                            {itemValue && (
                              <img
                                src={String(itemValue)}
                                alt="Preview"
                                className="w-16 h-16 object-cover rounded border"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            )}
                          </div>
                        ) : itemKey === 'active' && typeof itemValue === 'boolean' ? (
                          <label className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              checked={itemValue}
                              onChange={(e) => handleArrayContentChange(key, index, itemKey, e.target.checked)}
                              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="text-xs text-gray-600">Active</span>
                          </label>
                        ) : typeof itemValue === 'string' ? (
                          <input
                            type="text"
                            value={itemValue}
                            onChange={(e) => handleArrayContentChange(key, index, itemKey, e.target.value)}
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
                          />
                        ) : (
                          <input
                            type="text"
                            value={JSON.stringify(itemValue)}
                            onChange={(e) => {
                              try {
                                const parsed = JSON.parse(e.target.value);
                                handleArrayContentChange(key, index, itemKey, parsed);
                              } catch {
                                handleArrayContentChange(key, index, itemKey, e.target.value);
                              }
                            }}
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
                          />
                        )}
                      </div>
                    ))
                  ) : (
                    <input
                      type="text"
                      value={String(item)}
                      onChange={(e) => {
                        const newArray = [...value];
                        newArray[index] = e.target.value;
                        handleContentChange(key, newArray);
                      }}
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
                    />
                  )}
                </div>
              ))}
              {value.length === 0 && (
                <div className="text-center py-4 text-gray-500 text-sm">
                  No items yet. Click "Add Item" to create the first one.
                </div>
              )}
            </div>
          </div>
        );
      }

      if (typeof value === 'object' && value !== null) {
        return (
          <div key={key} className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              {key.charAt(0).toUpperCase() + key.slice(1)}
            </label>
            <div className="space-y-3 border border-gray-200 rounded-md p-3">
              {Object.entries(value).map(([subKey, subValue]) => 
                renderField(subKey, subValue, key)
              )}
            </div>
          </div>
        );
      }

      return (
        <div key={key} className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            {key.charAt(0).toUpperCase() + key.slice(1)}
          </label>
          <input
            type="text"
            value={String(value)}
            onChange={(e) => handleContentChange(key, e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      );
    };

    return (
      <div className="space-y-4">
        {Object.entries(editingContent).map(([key, value]) => renderField(key, value))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Module Editor</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pages */}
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
                  <div className="font-medium text-gray-900">{page.title}</div>
                  <div className="text-sm text-gray-500">{page.path}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Modules */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Modules
              {selectedPage && (
                <div className="relative">
                  <select
                    onChange={(e) => e.target.value && addModule(e.target.value)}
                    value=""
                    className="text-sm border border-gray-300 rounded px-2 py-1"
                  >
                    <option value="">Add Module</option>
                    {moduleTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedPage ? (
              <div className="space-y-2">
                {modules.map((module) => (
                  <div
                    key={module.id}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                      selectedModule?.id === module.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => selectModule(module)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900">{module.type}</div>
                        <div className="text-sm text-gray-500">
                          {module.content.title || module.content.name || 'No title'}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteConfirm({
                            show: true,
                            moduleId: module.id,
                            moduleName: module.type
                          });
                        }}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                ))}
                {modules.length === 0 && (
                  <div className="text-center text-gray-500 py-8">
                    No modules found
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center text-gray-500 py-8">
                Select a page to view modules
              </div>
            )}
          </CardContent>
        </Card>

        {/* Content Editor */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              {selectedModule ? `Edit ${selectedModule.type}` : 'Select a module'}
              {selectedModule && (
                <Button onClick={saveModule} size="sm">
                  <Save className="w-4 h-4 mr-2" />
                  Save
                </Button>
              )}
            </CardTitle>
            {/* Save Status Messages */}
            {saveStatus.type && (
              <div className={`flex items-center space-x-2 p-3 rounded-md ${
                saveStatus.type === 'success' 
                  ? 'bg-green-50 text-green-700 border border-green-200' 
                  : 'bg-red-50 text-red-700 border border-red-200'
              }`}>
                {saveStatus.type === 'success' ? (
                  <CheckCircle className="w-5 h-5 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                )}
                <span className="text-sm">{saveStatus.message}</span>
              </div>
            )}
          </CardHeader>
          <CardContent>
            {selectedModule ? (
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {renderContentEditor()}
              </div>
            ) : (
              <div className="text-center text-gray-500 py-8">
                Select a module to edit its content
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Media Selector Modal */}
      {showMediaSelector.show && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-4xl max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Select Image</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowMediaSelector({ show: false, key: '' })}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {media.filter(item => item.url.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i)).map((item) => (
                <div
                  key={item.id}
                  className="cursor-pointer border-2 border-transparent hover:border-blue-500 rounded-lg overflow-hidden"
                  onClick={() => selectMedia(item.url)}
                >
                  <img
                    src={item.url}
                    alt={item.alt_text}
                    className="w-full h-24 object-cover"
                  />
                  <div className="p-2 bg-gray-50">
                    <p className="text-xs text-gray-600 truncate">
                      {item.alt_text || 'No alt text'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            
            {media.filter(item => item.url.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i)).length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Image className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                <p>No images found. Upload some images in the Media section first.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm.show && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Delete Module</h3>
                <p className="text-sm text-gray-600">This action cannot be undone</p>
              </div>
            </div>
            
            <p className="text-gray-700 mb-6">
              Are you sure you want to delete the <strong>{deleteConfirm.moduleName}</strong> module?
            </p>
            
            <div className="flex space-x-3 justify-end">
              <Button
                variant="outline"
                onClick={() => setDeleteConfirm({ show: false, moduleId: '', moduleName: '' })}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => deleteModule(deleteConfirm.moduleId)}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                Delete Module
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};