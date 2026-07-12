import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Package, 
  Tag,
  Truck,
  ArrowRight,
  ArrowLeft
} from 'lucide-react';

interface ModuleCardProps {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
  color: string;
}

const ModuleCard: React.FC<ModuleCardProps> = ({ title, description, icon: Icon, path, color }) => {
  const navigate = useNavigate();

  return (
    <div 
      className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 lg:p-8 border border-gray-100 hover:shadow-xl transition-all duration-300 transform hover:scale-[1.02] lg:hover:scale-105 cursor-pointer group"
      onClick={() => navigate(path)}
    >
      <div className="flex flex-col h-full">
        <div className="flex-1">
          <div className={`${color} w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 rounded-2xl flex items-center justify-center mb-3 sm:mb-4 transition-transform duration-300 group-hover:scale-110`}>
            <Icon className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 text-white transition-transform duration-300" />
          </div>
          <h3 className="text-base sm:text-lg lg:text-xl font-semibold text-gray-900 font-poppins mb-2 sm:mb-3 leading-tight">
            {title}
          </h3>
          <p className="text-sm sm:text-base lg:text-base text-gray-600 leading-relaxed line-clamp-3">
            {description}
          </p>
        </div>
        
        <div className="flex justify-end mt-4 sm:mt-6">
          <div className="bg-gray-100 group-hover:bg-primary-500 group-hover:text-white p-2 sm:p-3 rounded-full transition-all duration-300">
            <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-300 group-hover:translate-x-1" />
          </div>
        </div>
      </div>
    </div>
  );
};

const Ingredientes: React.FC = () => {
  const navigate = useNavigate();

  const handleBackClick = () => {
    navigate('/menus');
  };

  const modules = [
    {
      title: 'Ingredientes',
      description: 'Gestiona el inventario completo de ingredientes disponibles',
      icon: Package,
      path: '/menus/ingredientes/lista',
      color: 'bg-primary-500'
    },
    {
      title: 'Categorías',
      description: 'Organiza ingredientes por categorías para mejor gestión',
      icon: Tag,
      path: '/menus/ingredientes/categorias',
      color: 'bg-secondary-500'
    },
    {
      title: 'Proveedores',
      description: 'Administra proveedores y sus datos de contacto',
      icon: Truck,
      path: '/menus/ingredientes/proveedores',
      color: 'bg-accent-500'
    }
  ];

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-8">
        <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={handleBackClick}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              aria-label="Volver a Recetas y Menús"
              title="Volver a Recetas y Menús"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 font-poppins">
                Gestión de Ingredientes
              </h1>
              <p className="text-sm sm:text-base text-gray-600 mt-1 sm:mt-2">
                Administra ingredientes y sus categorías
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Modules Grid */}
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
            {modules.map((module, index) => (
              <ModuleCard
                key={index}
                title={module.title}
                description={module.description}
                icon={module.icon}
                path={module.path}
                color={module.color}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Ingredientes;