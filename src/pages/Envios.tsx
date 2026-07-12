import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Truck,
  MapPin,
  Tag,
  Map,
  Users,
  ArrowRight,
  Navigation,
  Archive,
  Send,
  Route,
  Printer,
  FileText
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

interface LegacyCardProps {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
  color: string;
}

const LegacyCard: React.FC<LegacyCardProps> = ({ title, description, icon: Icon, path, color }) => {
  const navigate = useNavigate();

  return (
    <div
      className="bg-gray-50 rounded-xl p-4 border border-gray-200 hover:bg-white hover:shadow-md transition-all duration-200 cursor-pointer group"
      onClick={() => navigate(path)}
    >
      <div className="flex items-center space-x-3">
        <div className={`${color} w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 opacity-70 group-hover:opacity-100 transition-opacity duration-200`}>
          <Icon className="w-4 h-4 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-semibold text-gray-700 group-hover:text-gray-900 transition-colors duration-200 truncate">
            {title}
          </h4>
          <p className="text-xs text-gray-500 leading-snug mt-0.5 line-clamp-2">
            {description}
          </p>
        </div>
        <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600 flex-shrink-0 transition-all duration-200 group-hover:translate-x-0.5" />
      </div>
    </div>
  );
};

const steps = [
  {
    number: 1,
    icon: Send,
    title: 'Enviar Pedidos',
    description: 'Envia los pedidos a Hola Entregas desde el card "Hola Entregas".',
  },
  {
    number: 2,
    icon: Route,
    title: 'Crear Rutas y Asignar Repartidores',
    description: 'Crea las rutas de entrega y asigna los repartidores. Un nuevo repartidor debe crearse en Hola Entregas, importarse en la sección de repartidores y asignarle un número.',
  },
  {
    number: 3,
    icon: Printer,
    title: 'Imprimir Etiquetas',
    description: 'En "Rutas y Etiquetas Hola Entregas" imprime las etiquetas de entrega del día a entregar.',
  },
  {
    number: 4,
    icon: FileText,
    title: 'Imprimir Hojas de Pedido',
    description: 'En la sección "Hojas de Pedido", imprime las hojas de los pedidos.',
  },
];

const Envios: React.FC = () => {
  const activeModules = [
    {
      title: 'Hola Entregas',
      description: 'Envia pedidos a la aplicacion de Hola Entregas para seguimiento en tiempo real',
      icon: Navigation,
      path: '/envios/delivery-tracking',
      color: 'bg-amber-500',
    },
    {
      title: 'Repartidores Hola Entregas',
      description: 'Gestiona y vincula repartidores de la app Delivery Tracking con el sistema local',
      icon: Users,
      path: '/envios/repartidores-hola-entregas',
      color: 'bg-amber-500',
    },
    {
      title: 'Gestión de Rutas',
      description: 'Planifica rutas y genera etiquetas usando la app de Delivery Tracking',
      icon: Route,
      path: '/envios/rutas-hola-entregas',
      color: 'bg-amber-600',
    },
    {
      title: 'Hojas de Pedido',
      description: 'Genera y administra hojas de pedido para imprimir',
      icon: Tag,
      path: '/envios/etiquetas',
      color: 'bg-accent-500',
    },
    {
      title: 'Zonas de Entrega',
      description: 'Define y gestiona zonas geográficas de cobertura para entregas',
      icon: Map,
      path: '/envios/zonas-entrega',
      color: 'bg-purple-500',
    },
  ];

  const legacyModules = [
    {
      title: 'Shipday',
      description: 'Gestiona y rastrea todas las entregas programadas y completadas',
      icon: Truck,
      path: '/envios/lista-entregas',
      color: 'bg-primary-500',
    },
    {
      title: 'Rutas y Etiquetas',
      description: 'Planifica y optimiza rutas de entrega para mayor eficiencia',
      icon: MapPin,
      path: '/envios/rutas',
      color: 'bg-secondary-500',
    },
    {
      title: 'Repartidores',
      description: 'Administra el equipo de repartidores y sus datos de contacto',
      icon: Users,
      path: '/envios/repartidores',
      color: 'bg-blue-500',
    },
  ];

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-8">
        <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 font-poppins">
            Control de Envíos
          </h1>
          <p className="text-sm sm:text-base text-gray-600 mt-1 sm:mt-2">
            Coordina envíos, seguimiento y logística de entregas
          </p>
        </div>
      </div>

      <div className="px-4 sm:px-6 lg:px-8 pb-10">
        <div className="max-w-7xl mx-auto space-y-8">

          {/* Workflow Instructions */}
          <div className="bg-white rounded-2xl shadow-sm border border-blue-100 overflow-hidden">
            <div className="bg-blue-50 border-b border-blue-100 px-6 py-4">
              <h2 className="text-base font-semibold text-blue-900">Flujo de Trabajo — Día de Entrega</h2>
              <p className="text-sm text-blue-700 mt-0.5">Sigue estos pasos en orden para procesar las entregas del día.</p>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {steps.map((step) => {
                  const Icon = step.icon;
                  return (
                    <div key={step.number} className="flex flex-col">
                      <div className="flex items-center space-x-3 mb-2">
                        <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center flex-shrink-0 text-sm font-bold">
                          {step.number}
                        </div>
                        <Icon className="w-4 h-4 text-blue-500 flex-shrink-0" />
                        <span className="text-sm font-semibold text-gray-800 leading-tight">{step.title}</span>
                      </div>
                      <p className="text-xs text-gray-500 leading-relaxed pl-11">
                        {step.description}
                      </p>
                      {step.number < steps.length && (
                        <div className="hidden xl:flex items-center justify-end mt-3 pr-2">
                          <ArrowRight className="w-4 h-4 text-gray-300" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Active Modules Grid */}
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
              {activeModules.map((module, index) => (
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

          {/* OLD — Legacy Section */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="flex items-center space-x-3 px-6 py-4 border-b border-gray-100 bg-gray-50">
              <Archive className="w-5 h-5 text-gray-400" />
              <div>
                <div className="flex items-center space-x-2">
                  <h2 className="text-sm font-semibold text-gray-600">Sistema Anterior</h2>
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-gray-200 text-gray-500 tracking-wide">
                    OLD
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">Herramientas del sistema anterior. Usa el flujo de Hola Entregas para nuevas entregas.</p>
              </div>
            </div>
            <div className="p-4 sm:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {legacyModules.map((module, index) => (
                  <LegacyCard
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
      </div>
    </div>
  );
};

export default Envios;
