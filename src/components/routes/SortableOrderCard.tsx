import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import OrderCard from './OrderCard';
import { DeliveryOrder } from '../../types/delivery';
import { ShipdayOrderStatus } from '../../types/shipday';
import { TrackingOrderStatus } from '../../services/deliveryTrackingRoutesService';

interface SortableOrderCardProps {
  order: DeliveryOrder;
  shipdayStatus?: ShipdayOrderStatus;
  trackingStatus?: TrackingOrderStatus;
  timeFrameIndex?: number;
  customTimeStart?: string | null;
  customTimeEnd?: string | null;
  onTimeFrameChange?: (start: string, end: string) => void;
}

const SortableOrderCard: React.FC<SortableOrderCardProps> = ({ order, shipdayStatus, trackingStatus, timeFrameIndex, customTimeStart, customTimeEnd, onTimeFrameChange }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: order.order_id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={isDragging ? 'z-50' : ''}
    >
      <OrderCard
        order={order}
        isDragging={isDragging}
        shipdayStatus={shipdayStatus}
        trackingStatus={trackingStatus}
        timeFrameIndex={timeFrameIndex}
        customTimeStart={customTimeStart}
        customTimeEnd={customTimeEnd}
        onTimeFrameChange={onTimeFrameChange}
      />
    </div>
  );
};

export default SortableOrderCard;
