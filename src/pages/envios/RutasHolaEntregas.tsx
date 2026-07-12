import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Loader as Loader2, CircleAlert as AlertCircle, MapPin, Calendar, RotateCcw, RefreshCw, CircleCheck as CheckCircle, WifiOff, Tag, MessageCircle, Printer, MousePointerClick } from 'lucide-react';
import { calculateTimeFrame, formatTimeFrame, addMinutesToTime24 } from '../../utils/deliveryTimeFrames';
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  DragOverlay
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { DeliveryOrder } from '../../types/delivery';
import { DeliveryDriver } from '../../types/deliveryDriver';
import { deliveryService } from '../../services/deliveryService';
import { deliveryTrackingDriverService } from '../../services/deliveryTrackingDriverService';
import { deliveryTrackingRoutesService, TrackingOrderStatus } from '../../services/deliveryTrackingRoutesService';
import { manychatService } from '../../services/manychatService';
import { manychatConfigService } from '../../services/manychatConfigService';

import DroppableDriverList from '../../components/routes/DroppableDriverList';
import OrderCard from '../../components/routes/OrderCard';
import RouteLabelsPrint from '../../components/routes/RouteLabelsPrint';
import ManychatSyncModal, { ManychatSyncItem, ManychatSyncResult } from '../../components/routes/ManychatSyncModal';

const RutasHolaEntregas: React.FC = () => {
  const navigate = useNavigate();

  const getTodayString = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [startDate, setStartDate] = useState(getTodayString);
  const [endDate, setEndDate] = useState(getTodayString);

  const [ordersByDriver, setOrdersByDriver] = useState<{
    [driverId: string]: DeliveryOrder[];
    unassigned: DeliveryOrder[];
  }>({ unassigned: [] });
  const [availableDrivers, setAvailableDrivers] = useState<DeliveryDriver[]>([]);
  const [originalOrdersByDriver, setOriginalOrdersByDriver] = useState<{
    [driverId: string]: DeliveryOrder[];
    unassigned: DeliveryOrder[];
  }>({ unassigned: [] });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasChanges, setHasChanges] = useState(false);
  const [activeOrder, setActiveOrder] = useState<DeliveryOrder | null>(null);

  const [trackingConfigured, setTrackingConfigured] = useState(false);
  const [trackingStatusMap, setTrackingStatusMap] = useState<Map<string, TrackingOrderStatus>>(new Map());
  const [syncingDriverId, setSyncingDriverId] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncResult, setSyncResult] = useState<{ synced: number; failed: number; skipped: number } | null>(null);
  const [trackingAutoAssigned, setTrackingAutoAssigned] = useState(0);
  const [showLabelsPrint, setShowLabelsPrint] = useState(false);
  const [customTimeFrames, setCustomTimeFrames] = useState<{ [orderId: string]: { start: string; end: string } }>({});
  const [originalTimeFrames, setOriginalTimeFrames] = useState<{ [orderId: string]: { start: string; end: string } }>({});

  const [manychatConfigured, setManychatConfigured] = useState(false);
  const [showManychatSync, setShowManychatSync] = useState(false);
  const [manychatSyncItems, setManychatSyncItems] = useState<ManychatSyncItem[]>([]);
  const [manychatSyncing, setManychatSyncing] = useState(false);
  const [manychatResults, setManychatResults] = useState<ManychatSyncResult[] | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    })
  );

  useEffect(() => {
    loadData();
  }, [startDate, endDate]);

  useEffect(() => {
    const hasDataChanged = JSON.stringify(ordersByDriver) !== JSON.stringify(originalOrdersByDriver)
      || JSON.stringify(customTimeFrames) !== JSON.stringify(originalTimeFrames);
    setHasChanges(hasDataChanged);
  }, [ordersByDriver, originalOrdersByDriver, customTimeFrames, originalTimeFrames]);

  const loadTrackingStatus = useCallback(async () => {
    try {
      const map = await deliveryTrackingRoutesService.getTrackingOrderStatusMap(startDate);
      setTrackingStatusMap(map);
    } catch {
      // non-critical
    }
  }, [startDate]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      setSyncResult(null);
      setTrackingAutoAssigned(0);

      const ordersPromise = startDate === endDate
        ? deliveryService.getOrdersByDeliveryDate(startDate)
        : deliveryService.getOrdersByDeliveryDateRange({ start_date: startDate, end_date: endDate });

      const [allOrders, driversData, isConfigured, routesData, isManychatConfigured] = await Promise.all([
        ordersPromise,
        deliveryTrackingDriverService.getLinkedLocalDrivers(),
        deliveryTrackingRoutesService.isConfigured(),
        deliveryService.getDeliveryRoutesForDate(startDate),
        manychatConfigService.isConfigured()
      ]);

      const activeDrivers = driversData;
      setTrackingConfigured(isConfigured);
      setManychatConfigured(isManychatConfigured);

      let statusMap = new Map<string, TrackingOrderStatus>();
      let trackingSequenceMap = new Map<string, number>();

      if (isConfigured) {
        const [fetchedStatusMap, trackingRoutes] = await Promise.all([
          deliveryTrackingRoutesService.getTrackingOrderStatusMap(startDate),
          deliveryTrackingRoutesService.getRoutesFromTrackingApp(startDate),
        ]);
        statusMap = fetchedStatusMap;
        setTrackingStatusMap(statusMap);

        for (const route of trackingRoutes) {
          for (const routeOrder of route.orders) {
            if (routeOrder.sequence_position != null) {
              trackingSequenceMap.set(routeOrder.id, routeOrder.sequence_position);
            }
          }
        }
      }

      const orderSequenceMap = new Map<string, number>();
      for (const [orderNumber, trackingStatus] of statusMap.entries()) {
        const seq = trackingSequenceMap.get(trackingStatus.id);
        if (seq != null) {
          orderSequenceMap.set(orderNumber, seq);
        }
      }

      const routeLookup = new Map(routesData.map(r => [r.order_id, r]));

      for (const order of allOrders) {
        const trackingSeq = orderSequenceMap.get(order.order_id);
        if (trackingSeq != null) {
          order.route_sequence = trackingSeq;
        } else {
          const route = routeLookup.get(order.order_id);
          if (route) {
            order.route_sequence = route.route_sequence;
          }
        }
      }

      // Build a lookup: tracking_driver_id → local DeliveryDriver
      const trackingDriverToLocal = new Map<string, DeliveryDriver>();
      activeDrivers.forEach(driver => {
        if (driver.tracking_driver_id) {
          trackingDriverToLocal.set(driver.tracking_driver_id, driver);
        }
      });

      // Re-group orders using Tracking App as source of truth when available
      const grouped: { [driverId: string]: DeliveryOrder[]; unassigned: DeliveryOrder[] } = {
        unassigned: []
      };
      activeDrivers.forEach(d => { grouped[d.driver_id] = []; });

      let autoAssignedCount = 0;
      const dbUpdates: Array<{ orderId: string; driverId: string | null }> = [];

      for (const order of allOrders) {
        const trackingStatus = statusMap.get(order.order_id);

        if (trackingStatus?.driver_id) {
          const localDriver = trackingDriverToLocal.get(trackingStatus.driver_id);
          if (localDriver) {
            grouped[localDriver.driver_id].push({ ...order, driver_id: localDriver.driver_id, driver_name: localDriver.driver_name });
            autoAssignedCount++;
            if (order.driver_id !== localDriver.driver_id) {
              dbUpdates.push({ orderId: order.order_id, driverId: localDriver.driver_id });
            }
          } else {
            if (!grouped['unknown_carrier']) grouped['unknown_carrier'] = [];
            grouped['unknown_carrier'].push({ ...order, driver_id: order.driver_id });
          }
        } else if (trackingStatus) {
          // Order exists in Hola Entregas but has no driver — its route was deleted there.
          // Discard the stale local DB assignment and move to unassigned.
          grouped.unassigned.push({ ...order, driver_id: null, driver_name: null });
          if (order.driver_id) {
            dbUpdates.push({ orderId: order.order_id, driverId: null });
          }
        } else if (order.driver_id) {
          // Order is not in Hola Entregas at all. If the driver is linked to HE, HE is the
          // source of truth — absence from HE means the route was removed, so unassign.
          const localDriver = activeDrivers.find(d => d.driver_id === order.driver_id);
          if (isConfigured && localDriver?.tracking_driver_id) {
            grouped.unassigned.push({ ...order, driver_id: null, driver_name: null });
            dbUpdates.push({ orderId: order.order_id, driverId: null });
          } else {
            if (!grouped[order.driver_id]) grouped[order.driver_id] = [];
            grouped[order.driver_id].push(order);
          }
        } else {
          grouped.unassigned.push(order);
        }
      }

      Object.keys(grouped).forEach(key => {
        grouped[key].sort((a, b) => {
          if (a.route_sequence !== null && b.route_sequence !== null) return a.route_sequence - b.route_sequence;
          if (a.route_sequence !== null) return -1;
          if (b.route_sequence !== null) return 1;
          return a.order_customer_name.localeCompare(b.order_customer_name);
        });
      });

      const driversWithOrders = activeDrivers
        .filter(d => (grouped[d.driver_id]?.length ?? 0) > 0)
        .sort((a, b) => a.driver_name.localeCompare(b.driver_name));
      setAvailableDrivers(driversWithOrders);

      setOrdersByDriver(grouped);
      setOriginalOrdersByDriver(JSON.parse(JSON.stringify(grouped)));
      setTrackingAutoAssigned(autoAssignedCount);

      const loadedTimeFrames: { [orderId: string]: { start: string; end: string } } = {};
      for (const route of routesData) {
        if (route.delivery_time_start && route.delivery_time_end) {
          loadedTimeFrames[route.order_id] = {
            start: route.delivery_time_start,
            end: route.delivery_time_end,
          };
        }
      }
      setCustomTimeFrames(loadedTimeFrames);
      setOriginalTimeFrames(JSON.parse(JSON.stringify(loadedTimeFrames)));

      if (dbUpdates.length > 0) {
        deliveryService.updateMultipleOrderRouteSequences(
          dbUpdates.map(u => ({ orderId: u.orderId, driverId: u.driverId }))
        ).catch(err => console.warn('Failed to sync driver assignments to DB:', err));
      }
    } catch (err) {
      console.error('Error loading route data:', err);
      setError('Error al cargar los datos de rutas');
    } finally {
      setLoading(false);
    }
  };

  const handleStartDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newStart = e.target.value;
    setStartDate(newStart);
    if (endDate < newStart) setEndDate(newStart);
  };

  const handleEndDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newEnd = e.target.value;
    setEndDate(newEnd);
    if (startDate > newEnd) setStartDate(newEnd);
  };

  const handleBackClick = () => {
    navigate('/envios');
  };

  const handleResetChanges = () => {
    setOrdersByDriver(JSON.parse(JSON.stringify(originalOrdersByDriver)));
    setCustomTimeFrames(JSON.parse(JSON.stringify(originalTimeFrames)));
    setHasChanges(false);
  };

  const handleTimeFrameChange = (orderId: string, start: string, end: string, driverOrders: DeliveryOrder[]) => {
    const editedIndex = driverOrders.findIndex(o => o.order_id === orderId);
    setCustomTimeFrames(prev => {
      const updated = { ...prev, [orderId]: { start, end } };
      for (let i = editedIndex + 1; i < driverOrders.length; i++) {
        const offset = (i - editedIndex) * 10;
        const cascadeStart = addMinutesToTime24(start, offset);
        const cascadeEnd = addMinutesToTime24(end, offset);
        updated[driverOrders[i].order_id] = { start: cascadeStart, end: cascadeEnd };
      }
      return updated;
    });
  };

  const handleSaveChanges = async () => {
    try {
      setSaving(true);
      setError(null);

      const updates: Array<{
        orderId: string;
        driverId: string | null;
        sequence: number | null;
        deliveryTimeStart?: string | null;
        deliveryTimeEnd?: string | null;
        deliveryDate?: string;
      }> = [];

      Object.entries(ordersByDriver).forEach(([driverId, orders]) => {
        orders.forEach((order, index) => {
          const actualDriverId = driverId === 'unassigned' ? null : driverId;
          const sequence = actualDriverId ? index + 1 : null;
          const timeOverride = customTimeFrames[order.order_id];
          const defaultTime = actualDriverId ? calculateTimeFrame(index) : null;
          updates.push({
            orderId: order.order_id,
            driverId: actualDriverId,
            sequence,
            deliveryTimeStart: timeOverride?.start ?? defaultTime?.start ?? null,
            deliveryTimeEnd: timeOverride?.end ?? defaultTime?.end ?? null,
            deliveryDate: startDate,
          });
        });
      });

      await deliveryService.updateMultipleOrderRouteSequences(updates);
      await loadData();
      setHasChanges(false);

      const notification = document.createElement('div');
      notification.textContent = 'Rutas guardadas exitosamente';
      notification.style.cssText = `
        position: fixed; top: 20px; right: 20px; background: #10b981;
        color: white; padding: 12px 20px; border-radius: 8px; z-index: 1000;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); opacity: 0;
        transition: opacity 0.3s ease-in-out;
      `;
      document.body.appendChild(notification);
      setTimeout(() => { notification.style.opacity = '1'; }, 10);
      setTimeout(() => {
        notification.style.opacity = '0';
        setTimeout(() => { if (document.body.contains(notification)) document.body.removeChild(notification); }, 300);
      }, 3000);
    } catch (err) {
      console.error('Error saving route changes:', err);
      setError('Error al guardar los cambios de rutas');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncAllTracking = async () => {
    setSyncingAll(true);
    setSyncResult(null);
    setError(null);

    try {
      const result = await deliveryTrackingRoutesService.syncRoutesToTrackingApp(
        ordersByDriver,
        availableDrivers,
        startDate,
        trackingStatusMap
      );
      setSyncResult({ synced: result.synced, failed: result.failed, skipped: result.skipped });
      await loadData();

      if (result.failed > 0) {
        setError(`Sincronización completada con ${result.failed} error(es): ${result.errors[0] || ''}`);
      }
    } catch {
      setError('Error al sincronizar con Hola Entregas');
    } finally {
      setSyncingAll(false);
    }
  };

  const getDayOfWeekSpanish = (dateStr: string): string => {
    const days = ['Domingo', 'Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado'];
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return days[date.getDay()];
  };

  const getTimeFrameForOrder = (orderId: string, driverId: string): string => {
    const override = customTimeFrames[orderId];
    if (override) {
      const display = formatTimeFrame(override);
      return `${display.startFormatted} - ${display.endFormatted}`;
    }
    const driverOrders = ordersByDriver[driverId] || [];
    const index = driverOrders.findIndex(o => o.order_id === orderId);
    if (index === -1) return '';
    const tf = calculateTimeFrame(index);
    const display = formatTimeFrame(tf);
    return `${display.startFormatted} - ${display.endFormatted}`;
  };

  const handleOpenManychatSync = () => {
    const items: ManychatSyncItem[] = [];

    Object.entries(ordersByDriver).forEach(([driverId, orders]) => {
      if (driverId === 'unassigned') return;
      const driver = availableDrivers.find(d => d.driver_id === driverId);
      if (!driver) return;

      orders.forEach((order) => {
        if (!order.customer_phone || !order.delivery_date) return;
        const phone10 = order.customer_phone.replace(/\D/g, '').slice(-10);
        if (phone10.length !== 10) return;

        items.push({
          orderId: order.order_id,
          customerName: order.order_customer_name,
          customerPhone: phone10,
          formattedPhone: `521${phone10}`,
          deliveryDay: getDayOfWeekSpanish(order.delivery_date),
          horarioEntrega: getTimeFrameForOrder(order.order_id, driverId),
          driverName: driver.driver_name,
        });
      });
    });

    setManychatSyncItems(items);
    setManychatResults(null);
    setShowManychatSync(true);
  };

  const handleConfirmManychatSync = async () => {
    setManychatSyncing(true);
    const results: ManychatSyncResult[] = [];

    const whaPhoneFieldId = 13626542;

    for (const item of manychatSyncItems) {
      try {
        let subscriber = null;

        subscriber = await manychatService.findSubscriberByCustomField(whaPhoneFieldId, item.formattedPhone);

        if (!subscriber) {
          try {
            subscriber = await manychatService.findSubscriberByPhone(item.formattedPhone);
          } catch {
            // WhatsApp-only subscribers may not be found by system phone
          }
        }

        if (!subscriber) {
          results.push({
            orderId: item.orderId,
            customerName: item.customerName,
            status: 'not_found',
            message: `No encontrado (${item.formattedPhone})`,
          });
          continue;
        }

        await manychatService.setCustomFieldByName(subscriber.id, 'Delivery', item.deliveryDay);
        await manychatService.setCustomFieldByName(subscriber.id, 'Horario Entrega', item.horarioEntrega);

        results.push({
          orderId: item.orderId,
          customerName: item.customerName,
          status: 'success',
          message: `${item.deliveryDay} / ${item.horarioEntrega}`,
        });
      } catch (err: any) {
        results.push({
          orderId: item.orderId,
          customerName: item.customerName,
          status: 'error',
          message: err.message || 'Error desconocido',
        });
      }
    }

    setManychatResults(results);
    setManychatSyncing(false);
  };

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const draggedOrder = Object.values(ordersByDriver).flat().find(order => order.order_id === active.id);
    setActiveOrder(draggedOrder || null);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    let activeDriverId: string | null = null;
    let overDriverId: string | null = null;

    Object.entries(ordersByDriver).forEach(([driverId, orders]) => {
      if (orders.some(order => order.order_id === activeId)) {
        activeDriverId = driverId === 'unassigned' ? null : driverId;
      }
      if (orders.some(order => order.order_id === overId)) {
        overDriverId = driverId === 'unassigned' ? null : driverId;
      }
    });

    if (overId === 'unassigned') {
      overDriverId = null;
    } else if (availableDrivers.some(driver => driver.driver_id === overId)) {
      overDriverId = overId;
    }

    if (activeDriverId !== overDriverId) {
      setOrdersByDriver(prev => {
        const newOrdersByDriver = { ...prev };
        let movedOrder: DeliveryOrder | null = null;
        const activeListKey = activeDriverId || 'unassigned';
        const activeList = newOrdersByDriver[activeListKey];

        if (activeList) {
          const activeIndex = activeList.findIndex(order => order.order_id === activeId);
          if (activeIndex !== -1) {
            movedOrder = activeList[activeIndex];
            newOrdersByDriver[activeListKey] = activeList.filter(order => order.order_id !== activeId);
          }
        }

        if (movedOrder) {
          const targetListKey = overDriverId || 'unassigned';
          if (!newOrdersByDriver[targetListKey]) {
            newOrdersByDriver[targetListKey] = [];
          }

          if (overId !== targetListKey && newOrdersByDriver[targetListKey].some(order => order.order_id === overId)) {
            const overIndex = newOrdersByDriver[targetListKey].findIndex(order => order.order_id === overId);
            newOrdersByDriver[targetListKey].splice(overIndex, 0, movedOrder);
          } else {
            newOrdersByDriver[targetListKey].push(movedOrder);
          }

          if (trackingConfigured) {
            const targetDriver = overDriverId ? availableDrivers.find(d => d.driver_id === overDriverId) : null;
            deliveryTrackingRoutesService.syncSingleOrderAssignment(movedOrder, targetDriver || null, trackingStatusMap)
              .then(() => loadTrackingStatus())
              .catch(() => {});
          }
        }

        return newOrdersByDriver;
      });
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveOrder(null);

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    if (activeId === overId) return;

    Object.entries(ordersByDriver).forEach(([driverId, orders]) => {
      const activeIndex = orders.findIndex(order => order.order_id === activeId);
      const overIndex = orders.findIndex(order => order.order_id === overId);

      if (activeIndex !== -1 && overIndex !== -1) {
        setOrdersByDriver(prev => ({
          ...prev,
          [driverId]: arrayMove(orders, activeIndex, overIndex)
        }));
      }
    });
  };

  const getTotalOrders = () => Object.values(ordersByDriver).flat().length;

  const getAssignedDrivers = () =>
    Object.keys(ordersByDriver).filter(key => key !== 'unassigned' && ordersByDriver[key]?.length > 0).length;

  const getTrackingSubmittedCount = () => {
    if (!trackingConfigured) return 0;
    return Object.values(ordersByDriver).flat().filter(o => trackingStatusMap.has(o.order_id)).length;
  };

  const getTrackingAssignedCount = () => {
    if (!trackingConfigured) return 0;
    return Object.values(ordersByDriver).flat().filter(o => {
      const status = trackingStatusMap.get(o.order_id);
      return status && status.driver_id;
    }).length;
  };

  return (
    <>
    <div className="min-h-full bg-gray-50">
      <div className="bg-white shadow-sm border-b border-gray-200 mb-8">
        <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={handleBackClick}
                aria-label="Volver a Control de Envios"
                title="Volver a Control de Envios"
                className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 font-poppins">
                  Gestión de Rutas
                </h1>
                <p className="text-sm sm:text-base text-gray-600 mt-1">
                  Organiza y sincroniza rutas con la aplicacion Hola Entregas
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              {hasChanges && (
                <button
                  onClick={handleResetChanges}
                  disabled={saving}
                  className="flex items-center space-x-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Deshacer</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-6 lg:px-8">
        <div className="max-w-full">
          {/* Actions Section */}
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Acciones</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {trackingConfigured && (
              <button
                onClick={handleSyncAllTracking}
                disabled={syncingAll || hasChanges}
                className="flex items-start gap-4 p-5 bg-amber-50 rounded-2xl shadow-sm border border-amber-200 hover:bg-amber-100 hover:border-amber-300 hover:shadow-md transition-all duration-200 text-left disabled:opacity-50 disabled:cursor-not-allowed group relative"
              >
                <MousePointerClick className="w-4 h-4 text-amber-400 absolute top-3 right-3 opacity-60 group-hover:opacity-100 transition-opacity" />
                <div className="w-11 h-11 rounded-xl bg-amber-200 flex items-center justify-center flex-shrink-0 group-hover:bg-amber-300 transition-colors">
                  {syncingAll ? (
                    <Loader2 className="w-5 h-5 text-amber-700 animate-spin" />
                  ) : (
                    <RefreshCw className="w-5 h-5 text-amber-700" />
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-amber-900 text-sm">Sincronizar con Hola Entregas</h3>
                  <p className="text-xs text-amber-700/70 mt-1 leading-relaxed">Actualiza las rutas con los cambios mas recientes de la app Hola Entregas</p>
                </div>
              </button>
            )}

            {manychatConfigured && (
              <button
                onClick={handleOpenManychatSync}
                disabled={hasChanges || getTotalOrders() === 0}
                className="flex items-start gap-4 p-5 bg-green-50 rounded-2xl shadow-sm border border-green-200 hover:bg-green-100 hover:border-green-300 hover:shadow-md transition-all duration-200 text-left disabled:opacity-50 disabled:cursor-not-allowed group relative"
              >
                <MousePointerClick className="w-4 h-4 text-green-400 absolute top-3 right-3 opacity-60 group-hover:opacity-100 transition-opacity" />
                <div className="w-11 h-11 rounded-xl bg-green-200 flex items-center justify-center flex-shrink-0 group-hover:bg-green-300 transition-colors">
                  <MessageCircle className="w-5 h-5 text-green-700" />
                </div>
                <div>
                  <h3 className="font-semibold text-green-900 text-sm">Enviar Horarios a ManyChat</h3>
                  <p className="text-xs text-green-700/70 mt-1 leading-relaxed">Envia los horarios de entrega de los clientes a ManyChat para notificaciones</p>
                </div>
              </button>
            )}

            <button
              onClick={() => setShowLabelsPrint(true)}
              disabled={hasChanges || getTotalOrders() === 0}
              className="flex items-start gap-4 p-5 bg-blue-50 rounded-2xl shadow-sm border border-blue-200 hover:bg-blue-100 hover:border-blue-300 hover:shadow-md transition-all duration-200 text-left disabled:opacity-50 disabled:cursor-not-allowed group relative"
            >
              <MousePointerClick className="w-4 h-4 text-blue-400 absolute top-3 right-3 opacity-60 group-hover:opacity-100 transition-opacity" />
              <div className="w-11 h-11 rounded-xl bg-blue-200 flex items-center justify-center flex-shrink-0 group-hover:bg-blue-300 transition-colors">
                <Printer className="w-5 h-5 text-blue-700" />
              </div>
              <div>
                <h3 className="font-semibold text-blue-900 text-sm">Imprimir Etiquetas</h3>
                <p className="text-xs text-blue-700/70 mt-1 leading-relaxed">Genera e imprime las etiquetas de entrega para los pedidos cargados</p>
              </div>
            </button>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 mb-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Rango de Fechas de Entrega
                </label>
                <div className="flex items-center gap-3">
                  <div className="relative flex-1">
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="date"
                      id="start_date"
                      value={startDate}
                      onChange={handleStartDateChange}
                      disabled={loading || saving}
                      className="w-full pl-9 pr-3 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                    />
                  </div>
                  <span className="text-gray-400 text-sm font-medium flex-shrink-0">hasta</span>
                  <div className="relative flex-1">
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="date"
                      id="end_date"
                      value={endDate}
                      min={startDate}
                      onChange={handleEndDateChange}
                      disabled={loading || saving}
                      className="w-full pl-9 pr-3 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className={`grid gap-4 ${trackingConfigured ? 'grid-cols-4' : 'grid-cols-2'}`}>
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary-600">{getTotalOrders()}</div>
                  <div className="text-xs text-gray-600">Total Pedidos</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-secondary-600">{getAssignedDrivers()}</div>
                  <div className="text-xs text-gray-600">Repartidores</div>
                </div>
                {trackingConfigured && (
                  <>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-amber-500">{getTrackingSubmittedCount()}</div>
                      <div className="text-xs text-gray-600">En Tracking</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-sky-600">{getTrackingAssignedCount()}</div>
                      <div className="text-xs text-gray-600">Asignados</div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {!trackingConfigured && (
              <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded-xl flex items-center space-x-2">
                <WifiOff className="w-4 h-4 text-gray-400 flex-shrink-0" />
                <span className="text-sm text-gray-500">
                  Hola Entregas no esta configurado. Las asignaciones se guardaran localmente solamente.
                </span>
              </div>
            )}

            {trackingConfigured && trackingAutoAssigned > 0 && !loading && (
              <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span className="text-sm text-amber-800">
                  {trackingAutoAssigned} pedido{trackingAutoAssigned !== 1 ? 's' : ''} asignado{trackingAutoAssigned !== 1 ? 's' : ''} automaticamente desde Hola Entregas
                </span>
              </div>
            )}

            {syncResult && !error && (
              <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span className="text-sm text-amber-800">
                  Sincronizacion completada: {syncResult.synced} ruta{syncResult.synced !== 1 ? 's' : ''} sincronizada{syncResult.synced !== 1 ? 's' : ''}
                  {syncResult.skipped > 0 && `, ${syncResult.skipped} sin pedidos en Tracking`}
                  {syncResult.failed > 0 && `, ${syncResult.failed} error(es)`}
                </span>
              </div>
            )}

          </div>

          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center space-x-2">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          )}

          {hasChanges && (
            <div className="mb-4 flex items-center justify-between bg-white rounded-xl shadow-sm border border-yellow-200 px-5 py-3">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-yellow-600" />
                <span className="text-sm text-yellow-800">Tienes cambios sin guardar</span>
              </div>
              <button
                onClick={handleSaveChanges}
                disabled={saving}
                className="flex items-center space-x-2 bg-primary-500 hover:bg-primary-600 text-white px-5 py-2 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none text-sm"
              >
                {saving ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /><span>Guardando...</span></>
                ) : (
                  <><Save className="w-4 h-4" /><span>Guardar Rutas</span></>
                )}
              </button>
            </div>
          )}

          {loading ? (
            <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary-500 mx-auto mb-4" />
              <p className="text-gray-600">Cargando rutas de entrega...</p>
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCorners}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDragEnd={handleDragEnd}
            >
              <div className="space-y-6">
                <DroppableDriverList
                  driver={null}
                  orders={ordersByDriver.unassigned || []}
                  isUnassigned={true}
                  selectedDate={startDate}
                  trackingStatusMap={trackingStatusMap}
                />

                {availableDrivers.map((driver) => {
                  const driverOrders = ordersByDriver[driver.driver_id] || [];
                  return (
                    <DroppableDriverList
                      key={driver.driver_id}
                      driver={driver}
                      orders={driverOrders}
                      selectedDate={startDate}
                      customTimeFrames={customTimeFrames}
                      onTimeFrameChange={handleTimeFrameChange}
                      trackingStatusMap={trackingStatusMap}
                    />
                  );
                })}

                {(ordersByDriver['unknown_carrier']?.length ?? 0) > 0 && (
                  <div className="bg-white rounded-2xl shadow-lg border-2 border-orange-200">
                    <div className="p-4 sm:p-6 border-b border-orange-100 bg-orange-50 rounded-t-2xl">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
                          <AlertCircle className="w-5 h-5 text-orange-500" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">Repartidor Desconocido (Hola Entregas)</h3>
                          <p className="text-xs text-orange-700 mt-0.5">
                            {ordersByDriver['unknown_carrier'].length} pedido{ordersByDriver['unknown_carrier'].length !== 1 ? 's' : ''} asignado{ordersByDriver['unknown_carrier'].length !== 1 ? 's' : ''} en Hola Entregas a un repartidor no registrado localmente
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="p-4 sm:p-6 space-y-3">
                      {ordersByDriver['unknown_carrier'].map(order => (
                        <OrderCard
                          key={order.order_id}
                          order={order}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <DragOverlay>
                {activeOrder ? (
                  <OrderCard
                    order={activeOrder}
                    isDragging={true}
                  />
                ) : null}
              </DragOverlay>
            </DndContext>
          )}

          {!loading && getTotalOrders() > 0 && (
            <div className="mt-8 bg-blue-50 border border-blue-200 rounded-xl p-6">
              <div className="flex items-start space-x-3">
                <MapPin className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-medium text-blue-900 mb-2">
                    Instrucciones de Uso
                  </h3>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>- <strong>Arrastra pedidos</strong> entre las listas de repartidores para asignar o reasignar entregas</li>
                    <li>- <strong>Reordena pedidos</strong> dentro de cada lista para optimizar la ruta de entrega</li>
                    <li>- <strong>Mueve a "Sin Asignar"</strong> para quitar la asignacion de un pedido</li>
                    <li>- <strong>Guarda los cambios</strong> cuando termines de organizar las rutas</li>
                    {trackingConfigured && (
                      <>
                        <li>- <strong>Al arrastrar un pedido</strong>, la asignacion en Hola Entregas se actualiza automaticamente si el pedido fue enviado</li>
                        <li>- <strong>Sync Hola Entregas</strong> crea/actualiza rutas en la app con los pedidos asignados a cada repartidor</li>
                      </>
                    )}
                    <li>- <strong>Exporta CSV</strong> de cada repartidor para obtener un reporte detallado de sus entregas</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {!loading && getTotalOrders() === 0 && (
            <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
              <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <MapPin className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                No hay entregas programadas
              </h3>
              <p className="text-gray-600 mb-4">
                No se encontraron pedidos para el rango de fechas seleccionado
              </p>
              <button
                onClick={() => navigate('/envios/delivery-tracking')}
                className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-colors"
              >
                Ver Delivery Tracking
              </button>
            </div>
          )}
        </div>
      </div>
    </div>

    {showLabelsPrint && (
      <RouteLabelsPrint
        ordersByDriver={ordersByDriver}
        availableDrivers={availableDrivers}
        selectedDate={startDate}
        onClose={() => setShowLabelsPrint(false)}
      />
    )}

    {showManychatSync && (
      <ManychatSyncModal
        items={manychatSyncItems}
        onConfirm={handleConfirmManychatSync}
        onClose={() => { setShowManychatSync(false); setManychatResults(null); }}
        syncing={manychatSyncing}
        results={manychatResults}
      />
    )}
    </>
  );
};

export default RutasHolaEntregas;
