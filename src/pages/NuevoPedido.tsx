import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Loader as Loader2, CircleAlert as AlertCircle, ShoppingCart, Tag, CircleCheck as CheckCircle, Circle as XCircle, Truck } from 'lucide-react';
import { DollarSign } from 'lucide-react';
import { CustomerWithDetails, AssociatedCustomer } from '../types/customer';
import { SelectedWeek } from '../types/week';
import { MealPlan } from '../types/mealPlan';
import { DeliveryOption } from '../types/deliveryOption';
import { BankAccount } from '../types/bankAccount';
import { PendingOrderItem, BILLABLE_MEAL_TYPES } from '../types/orderMenu';
import { CreateOrderData } from '../types/order';
import { Discount } from '../types/discount';
import { Coupon } from '../types/coupon';
import { orderService } from '../services/orderService';
import { bankAccountService } from '../services/bankAccountService';
import { discountService } from '../services/discountService';
import { couponService } from '../services/couponService';
import { customerAssociationService } from '../services/customerAssociationService';
import CustomerSearchDropdown from '../components/orders/CustomerSearchDropdown';
import CustomerRestrictionsDisplay from '../components/orders/CustomerRestrictionsDisplay';
import BasicInformationSection from '../components/orders/BasicInformationSection';
import WeekManagementSection from '../components/orders/WeekManagementSection';
import MenuPlanningSection from '../components/orders/MenuPlanningSection';
import OrderSummary, { DiscountWithAmount } from '../components/orders/OrderSummary';
import InvoiceGenerationSection from '../components/orders/InvoiceGenerationSection';
import BankAccountSelector from '../components/bankAccounts/BankAccountSelector';
import CouponInput from '../components/orders/CouponInput';
import CustomDiscountInput from '../components/orders/CustomDiscountInput';
import { calculatePriceBreakdown } from '../utils/priceCalculations';
import { ingredientService } from '../services/ingredientService';
import { isCustomerFirstOrder } from '../customer/services/customerOrderService';
import BlockedDishWarningModal, { BlockedDishConflict } from '../components/orders/BlockedDishWarningModal';
import { detectBlockedDishConflicts } from '../utils/blockedDishUtils';
import { supabase } from '../config/supabase';
import { syncOrderToHolaEntregas, AutoSyncResult } from '../utils/holaEntregasAutoSync';

const NuevoPedido: React.FC = () => {
  const navigate = useNavigate();
  
  // Form state
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerWithDetails | null>(null);
  const [selectedWeeks, setSelectedWeeks] = useState<SelectedWeek[]>([]);
  const [activeWeek, setActiveWeek] = useState<SelectedWeek | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<MealPlan | null>(null);
  const [selectedDeliveryOption, setSelectedDeliveryOption] = useState<DeliveryOption | null>(null);
  const [selectedBankAccount, setSelectedBankAccount] = useState<BankAccount | null>(null);
  const [selectedFamilyMemberId, setSelectedFamilyMemberId] = useState<string | null>(null);
  const [orderItems, setOrderItems] = useState<PendingOrderItem[]>([]);
  const [availableDiscounts, setAvailableDiscounts] = useState<Discount[]>([]);
  const [appliedDiscountsWithAmounts, setAppliedDiscountsWithAmounts] = useState<DiscountWithAmount[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponDiscountAmount, setCouponDiscountAmount] = useState<number>(0);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [isFirstOrderCustomer, setIsFirstOrderCustomer] = useState(false);
  const [customDiscountAmount, setCustomDiscountAmount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [restrictionNames, setRestrictionNames] = useState<string[]>([]);
  const [loadingRestrictions, setLoadingRestrictions] = useState(false);
  const [showBlockedWarningModal, setShowBlockedWarningModal] = useState(false);
  const [blockedDishConflicts, setBlockedDishConflicts] = useState<BlockedDishConflict[]>([]);
  const [associatedCustomers, setAssociatedCustomers] = useState<AssociatedCustomer[]>([]);
  const [orderConfirmation, setOrderConfirmation] = useState<{
    orderId: string;
    invoiceNumber: string;
    sync: AutoSyncResult;
  } | null>(null);

  // Order basic info
  const [weekDeliveryDates, setWeekDeliveryDates] = useState<Record<string, string>>({});
  const [orderNotes, setOrderNotes] = useState('');
  const [isPaid, setIsPaid] = useState(false);
  const [paymentDate, setPaymentDate] = useState<string>('');

  const handleApplyCustomDiscount = (amount: number) => {
    setCustomDiscountAmount(amount);
  };

  const handleApplyCoupon = async (code: string) => {
    try {
      setValidatingCoupon(true);
      setCouponError(null);

      // Calculate order total before custom discount for coupon validation
      if (!selectedDeliveryOption || orderItems.length === 0) {
        setCouponError('No hay suficiente información del pedido para aplicar el cupón');
        return;
      }

      const itemsTotal = orderItems.reduce((total, item) => {
        if (BILLABLE_MEAL_TYPES.includes(item.meal_type as any)) {
          return total + (item.meal_plan_price * item.quantity);
        }
        return total;
      }, 0);

      const totalPlanDiscounts = appliedDiscountsWithAmounts.reduce((sum, d) => sum + d.amount, 0);
      const deliveryPrice = selectedDeliveryOption.delivery_options_price;
      const taxRate = 16;

      const priceBreakdown = calculatePriceBreakdown(
        itemsTotal,
        totalPlanDiscounts,
        deliveryPrice,
        0, // No coupon yet
        0, // No custom discount for validation
        taxRate
      );

      const orderTotal = priceBreakdown.totalBeforeCustomDiscount;

      // Validate coupon
      const result = await couponService.validateCoupon(
        code,
        selectedCustomer?.id || null,
        orderTotal
      );

      if (result.valid && result.coupon && result.discount_amount !== undefined) {
        setAppliedCoupon(result.coupon);
        setCouponDiscountAmount(result.discount_amount);
        setCouponError(null);
      } else {
        setCouponError(result.message || 'Cupón no válido');
      }
    } catch (err: any) {
      console.error('Error applying coupon:', err);
      setCouponError(err.message || 'Error al validar el cupón');
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponDiscountAmount(0);
    setCouponError(null);
  };

  // Load available discounts on component mount
  useEffect(() => {
    loadDiscounts();
  }, []);

  // Recalculate discount when order items change
  useEffect(() => {
    calculateAndApplyDiscounts();
  }, [orderItems, availableDiscounts]);

  // Recalculate coupon discount amount when order total changes
  useEffect(() => {
    if (!appliedCoupon || orderItems.length === 0 || !selectedDeliveryOption) {
      if (appliedCoupon && (orderItems.length === 0 || !selectedDeliveryOption)) setCouponDiscountAmount(0);
      return;
    }

    const itemsTotal = orderItems.reduce((total, item) => {
      if (BILLABLE_MEAL_TYPES.includes(item.meal_type as any)) {
        return total + (item.meal_plan_price * item.quantity);
      }
      return total;
    }, 0);

    const totalPlanDiscounts = appliedDiscountsWithAmounts.reduce((sum, d) => sum + d.amount, 0);
    const deliveryPrice = selectedDeliveryOption.delivery_options_price;
    const priceBreakdown = calculatePriceBreakdown(itemsTotal, totalPlanDiscounts, deliveryPrice, 0, 0, 16);
    const newDiscountAmount = couponService.calculateDiscount(appliedCoupon, priceBreakdown.totalBeforeCustomDiscount);
    setCouponDiscountAmount(newDiscountAmount);
  }, [appliedCoupon, orderItems, appliedDiscountsWithAmounts, selectedDeliveryOption]);

  const loadDiscounts = async () => {
    try {
      const discounts = await discountService.getActiveDiscounts();
      setAvailableDiscounts(discounts);
    } catch (err) {
      console.error('Error loading discounts:', err);
    }
  };

  // Calculate dishes per plan type
  const calculateDishesPerPlan = (): Record<string, number> => {
    const planCounts: Record<string, number> = {};
    
    orderItems.forEach(item => {
      if (BILLABLE_MEAL_TYPES.includes(item.meal_type as any)) {
        const planName = item.meal_plan_name;
        planCounts[planName] = (planCounts[planName] || 0) + item.quantity;
      }
    });
    
    return planCounts;
  };

  // Get applicable discount for a specific plan and dish count
  const getApplicableDiscountForPlan = (mealPlansId: string, dishCount: number): Discount | null => {
    // Filter discounts for this meal plan
    const planDiscounts = availableDiscounts.filter(d => d.meal_plans_id === mealPlansId);

    // Find discounts where dishCount meets the threshold
    const applicableDiscounts = planDiscounts.filter(d => dishCount >= d.threshold);

    // Return the discount with the highest threshold (best discount)
    if (applicableDiscounts.length === 0) return null;

    return applicableDiscounts.reduce((best, current) =>
      current.threshold > best.threshold ? current : best
    );
  };

  // Calculate and apply all applicable discounts
  const calculateAndApplyDiscounts = () => {
    const dishesPerPlan = calculateDishesPerPlan();
    const discountsWithAmounts: DiscountWithAmount[] = [];

    // Check each plan for applicable discounts
    Object.entries(dishesPerPlan).forEach(([planName, dishCount]) => {
      // Find the meal_plans_id for this plan name
      const planItem = orderItems.find(item => item.meal_plan_name === planName);
      if (!planItem) return;

      const discount = getApplicableDiscountForPlan(planItem.meal_plans_id, dishCount);
      if (discount) {
        // Calculate discount amount for this plan
        const planItemsTotal = orderItems
          .filter(item =>
            BILLABLE_MEAL_TYPES.includes(item.meal_type as any) &&
            item.meal_plans_id === planItem.meal_plans_id
          )
          .reduce((total, item) => total + (item.meal_plan_price * item.quantity), 0);

        const planDiscountAmount = planItemsTotal * (discount.discount_percentage / 100);

        discountsWithAmounts.push({
          discount,
          amount: planDiscountAmount
        });
      }
    });

    setAppliedDiscountsWithAmounts(discountsWithAmounts);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!selectedCustomer) {
      newErrors.customer_id = 'Debe seleccionar un cliente';
    }

    if (selectedWeeks.length === 0) {
      newErrors.weeks = 'Debe agregar al menos una semana al pedido';
    }

    if (orderItems.length === 0) {
      newErrors.menu_items = 'Debe agregar al menos un elemento al menú';
    }

    if (!selectedDeliveryOption) {
      newErrors.delivery_option = 'Debe seleccionar una opción de envío';
    }

    // NEW: Bank account validation
    if (!selectedBankAccount) {
      newErrors.bank_account = 'Debe seleccionar una cuenta bancaria';
    }

    // Validate delivery dates for each selected week
    selectedWeeks.forEach(selectedWeek => {
      const weekId = selectedWeek.week.week_id;
      const deliveryDate = weekDeliveryDates[weekId];
      
      if (!deliveryDate) {
        newErrors[`delivery_date_${weekId}`] = 'Debe seleccionar una fecha de entrega para esta semana';
      }
    });

    if (orderNotes && orderNotes.length > 500) {
      newErrors.order_notes = 'Las notas no pueden exceder 500 caracteres';
    }

    console.log('Form validation errors:', newErrors);
    console.log('Form validation state:', {
      selectedCustomer: !!selectedCustomer,
      selectedWeeksCount: selectedWeeks.length,
      orderItemsCount: orderItems.length,
      selectedDeliveryOption: !!selectedDeliveryOption,
      selectedBankAccount: !!selectedBankAccount,
      hasDeliveryDates: Object.keys(weekDeliveryDates).length > 0
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Event handlers
  const handleCustomerSelect = async (customer: CustomerWithDetails | null) => {
    setSelectedCustomer(customer);
    setIsFirstOrderCustomer(false);
    setAppliedCoupon(null);
    setCouponDiscountAmount(0);
    setCouponError(null);
    setAssociatedCustomers([]);
    setSelectedFamilyMemberId(null);

    if (customer && errors.customer_id) {
      setErrors(prev => ({
        ...prev,
        customer_id: ''
      }));
    }

    if (customer && customer.customer_restrictions && customer.customer_restrictions.length > 0) {
      try {
        setLoadingRestrictions(true);
        const nameMap = await ingredientService.getIngredientNamesByIds(customer.customer_restrictions);
        const names = customer.customer_restrictions
          .map(id => nameMap.get(id))
          .filter((name): name is string => name !== undefined);
        setRestrictionNames(names);
      } catch (err) {
        console.error('Error loading restriction names:', err);
        setRestrictionNames([]);
      } finally {
        setLoadingRestrictions(false);
      }
    } else {
      setRestrictionNames([]);
    }

    if (customer) {
      try {
        const firstOrder = await isCustomerFirstOrder(customer.id);
        setIsFirstOrderCustomer(firstOrder);

        if (firstOrder) {
          const result = await couponService.validateCoupon('PRIMERPEDIDO', customer.id, 0);
          if (result.valid && result.coupon) {
            setAppliedCoupon(result.coupon);
            setCouponDiscountAmount(0);
          }
        }
      } catch (err) {
        console.error('Error checking first order status:', err);
      }

      try {
        const associations = await customerAssociationService.getAssociatedCustomers(customer.id);
        setAssociatedCustomers(associations);
      } catch (err) {
        console.error('Error loading associated customers:', err);
      }
    }
  };

  const handleWeeksChange = (weeks: SelectedWeek[]) => {
    setSelectedWeeks(weeks);
    
    if (activeWeek && !weeks.find(w => w.tempId === activeWeek.tempId)) {
      setActiveWeek(null);
      setSelectedPlan(null);
    }
    
    if (weeks.length > 0 && errors.weeks) {
      setErrors(prev => ({
        ...prev,
        weeks: ''
      }));
    }
  };

  const handleWeekSelect = (week: SelectedWeek) => {
    setActiveWeek(week);
    setSelectedPlan(null);
  };

  const handlePlanSelect = (plan: MealPlan | null) => {
    setSelectedPlan(plan);
  };

  const handleFamilyMemberSelect = (familyMemberId: string | null) => {
    setSelectedFamilyMemberId(familyMemberId);
  };

  const handleDeliveryOptionSelect = (option: DeliveryOption | null) => {
    setSelectedDeliveryOption(option);
    
    if (option && errors.delivery_option) {
      setErrors(prev => ({
        ...prev,
        delivery_option: ''
      }));
    }
  };

  // NEW: Bank account selection handler
  const handleBankAccountSelect = (account: BankAccount | null) => {
    setSelectedBankAccount(account);
    
    if (account && errors.bank_account) {
      setErrors(prev => ({
        ...prev,
        bank_account: ''
      }));
    }
  };

  const handleWeekDeliveryDateChange = (weekId: string, date: string) => {
    setWeekDeliveryDates(prev => ({
      ...prev,
      [weekId]: date
    }));
    
    // Clear delivery date error for this week when a date is selected
    if (date && errors[`delivery_date_${weekId}`]) {
      setErrors(prev => ({
        ...prev,
        [`delivery_date_${weekId}`]: ''
      }));
    }
  };

  const handleOrderNotesChange = (notes: string) => {
    setOrderNotes(notes);
    
    if (errors.order_notes) {
      setErrors(prev => ({
        ...prev,
        order_notes: ''
      }));
    }
  };

  const handlePaymentStatusChange = (paid: boolean) => {
    setIsPaid(paid);
    if (paid && !paymentDate) {
      setPaymentDate(new Date().toISOString().split('T')[0]);
    } else if (!paid) {
      setPaymentDate('');
    }
  };

  const handleAddToOrder = (item: PendingOrderItem) => {
    // Validate item before adding
    if (!item.meal_plans_id) {
      console.error('Cannot add item without meal_plans_id:', item);
      setError('Error: El platillo no tiene un plan de comidas asignado. Por favor, selecciona un plan primero.');
      return;
    }

    if (!item.week_id && !item.week_name) {
      console.error('Cannot add item without week_id or week_name:', item);
      setError('Error: El platillo no tiene una semana asignada.');
      return;
    }

    if (item.quantity <= 0) {
      console.error('Cannot add item with zero or negative quantity:', item);
      setError('Error: La cantidad debe ser mayor a 0.');
      return;
    }

    setOrderItems(prev => {
      const existingItemIndex = prev.findIndex(existingItem =>
        existingItem.meal_type === item.meal_type &&
        existingItem.day_of_week === item.day_of_week &&
        existingItem.meal_plans_id === item.meal_plans_id &&
        existingItem.week_name === item.week_name &&
        existingItem.family_member_id === item.family_member_id
      );

      if (existingItemIndex !== -1) {
        const updatedItems = [...prev];
        updatedItems[existingItemIndex] = {
          ...updatedItems[existingItemIndex],
          quantity: updatedItems[existingItemIndex].quantity + item.quantity
        };
        return updatedItems;
      } else {
        return [...prev, item];
      }
    });

    // Clear menu items error when items are added
    if (errors.menu_items) {
      setErrors(prev => ({
        ...prev,
        menu_items: ''
      }));
    }

    // Clear general error on successful add
    if (error) {
      setError(null);
    }
  };

  const handleRemoveOrderItem = (itemToRemove: PendingOrderItem | string) => {
    setOrderItems(prev => {
      if (typeof itemToRemove === 'string') {
        const itemIndex = prev.findIndex(item => item.tempId === itemToRemove);
        if (itemIndex === -1) return prev;

        const item = prev[itemIndex];
        if (item.quantity > 1) {
          const updatedItems = [...prev];
          updatedItems[itemIndex] = {
            ...item,
            quantity: item.quantity - 1
          };
          return updatedItems;
        } else {
          return prev.filter(item => item.tempId !== itemToRemove);
        }
      } else {
        return prev.filter(item => !(
          item.meal_type === itemToRemove.meal_type &&
          item.day_of_week === itemToRemove.day_of_week &&
          item.meal_plans_id === itemToRemove.meal_plans_id &&
          item.week_name === itemToRemove.week_name &&
          (item.family_member_id || null) === (itemToRemove.family_member_id || null)
        ));
      }
    });
  };

  // Calculate total price for order using centralized utility
  const calculateOrderTotal = () => {
    const itemsTotal = orderItems.reduce((total, item) => {
      if (BILLABLE_MEAL_TYPES.includes(item.meal_type as any)) {
        return total + (item.meal_plan_price * item.quantity);
      }
      return total;
    }, 0);

    // Apply plan-specific discounts
    const totalPlanDiscounts = appliedDiscountsWithAmounts.reduce((sum, d) => sum + d.amount, 0);

    // Get delivery price
    const deliveryPrice = selectedDeliveryOption ? selectedDeliveryOption.delivery_options_price : 0;

    // Use centralized calculation utility
    const taxRate = 16;
    const priceBreakdown = calculatePriceBreakdown(
      itemsTotal,
      totalPlanDiscounts,
      deliveryPrice,
      couponDiscountAmount,
      customDiscountAmount,
      taxRate
    );

    return priceBreakdown.finalTotal;
  };

  // NEW: Update bank account balance after successful order creation
  const updateBankAccountBalance = async (accountId: string, amount: number) => {
    try {
      // Get current account balance
      const account = await bankAccountService.getAccountById(accountId);
      if (!account) {
        throw new Error('Cuenta bancaria no encontrada');
      }

      // Update balance by adding the order total
      const newBalance = account.account_balance + amount;
      await bankAccountService.updateAccount(accountId, {
        account_balance: newBalance
      });

      console.log(`Bank account ${accountId} balance updated: ${account.account_balance} + ${amount} = ${newBalance}`);
    } catch (error) {
      console.error('Error updating bank account balance:', error);
      throw new Error(`Error al actualizar el saldo de la cuenta: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  };

  const handleBackClick = () => {
    navigate('/pedidos');
  };


  const executeCreateOrder = async () => {
    try {
      setLoading(true);
      setError(null);

      // Final validation: Check that all order items have required fields
      const invalidItems = orderItems.filter(item =>
        !item.meal_plans_id || !item.week_id || item.quantity <= 0
      );

      if (invalidItems.length > 0) {
        setError(`Error: ${invalidItems.length} platillo(s) no tienen la información completa (plan de comida o semana faltante). Intenta remover y agregar nuevamente los platillos.`);
        setLoading(false);
        return;
      }

      const orderTotal = calculateOrderTotal();

      // Determine if this is a grouped (multi-member) order
      const memberIds = new Set(orderItems.map(item => item.family_member_id || null));
      const hasMultipleMembers = memberIds.size > 1 || (memberIds.size === 1 && !memberIds.has(null));

      if (hasMultipleMembers && associatedCustomers.length > 0) {
        // Grouped order: create one order per family member
        const primaryCustomer = {
          id: selectedCustomer!.customer_id,
          name: selectedCustomer!.full_name || `${selectedCustomer!.customer_name} ${selectedCustomer!.customer_lastname}`,
          email: selectedCustomer!.customer_email || '',
        };

        // Build family members array with their items
        const familyMembers: Array<{ id: string; name: string; email: string | null; items: PendingOrderItem[] }> = [];

        // Primary customer items (family_member_id is null)
        const primaryItems = orderItems.filter(item => !item.family_member_id);
        if (primaryItems.length > 0) {
          familyMembers.push({
            id: selectedCustomer!.customer_id,
            name: primaryCustomer.name,
            email: selectedCustomer!.customer_email || null,
            items: primaryItems,
          });
        }

        // Associated customer items
        for (const assoc of associatedCustomers) {
          const memberItems = orderItems.filter(item => item.family_member_id === assoc.customer.id);
          if (memberItems.length > 0) {
            familyMembers.push({
              id: assoc.customer.customer_id,
              name: `${assoc.customer.customer_name} ${assoc.customer.customer_lastname}`.trim(),
              email: assoc.customer.customer_email || null,
              items: memberItems,
            });
          }
        }

        const totalPlanDiscounts = appliedDiscountsWithAmounts.reduce((sum, d) => sum + d.amount, 0);

        const groupedResult = await orderService.createGroupedOrders(
          primaryCustomer,
          familyMembers,
          selectedWeeks,
          orderItems,
          selectedDeliveryOption!,
          totalPlanDiscounts,
          couponDiscountAmount,
          customDiscountAmount,
          weekDeliveryDates,
          selectedBankAccount || undefined,
          isPaid,
          isPaid ? paymentDate : undefined,
          orderNotes || null,
          orderTotal
        );

        const primaryCreatedOrder = groupedResult.orders[0];
        const sync = primaryCreatedOrder
          ? await syncOrderToHolaEntregas(primaryCreatedOrder.order_id, weekDeliveryDates)
          : { skipped: true, results: [] };
        setOrderConfirmation({
          orderId: primaryCreatedOrder?.order_id || '',
          invoiceNumber: primaryCreatedOrder?.order_invoice_number || '',
          sync,
        });
      } else {
        // Single order (standard flow)
        const orderData: CreateOrderData = {
          customer_id: selectedCustomer!.customer_id,
          order_customer_name: selectedCustomer!.full_name || `${selectedCustomer!.customer_name} ${selectedCustomer!.customer_lastname}`,
          order_customer_email: selectedCustomer!.customer_email,
          order_total_price: orderTotal,
          order_invoice_number: '',
          order_status: isPaid ? 'completed' : 'pending',
          order_notes: orderNotes || null
        };

        const totalPlanDiscounts = appliedDiscountsWithAmounts.reduce((sum, d) => sum + d.amount, 0);
        const createdOrder = await orderService.createCompleteOrder(
          orderData,
          selectedWeeks,
          orderItems,
          selectedDeliveryOption!,
          totalPlanDiscounts,
          couponDiscountAmount,
          customDiscountAmount,
          weekDeliveryDates,
          selectedBankAccount,
          isPaid,
          isPaid ? paymentDate : undefined
        );

        // Fetch fresh order to get updated invoice number
        const { data: freshOrder } = await supabase
          .from('orders')
          .select('order_invoice_number')
          .eq('id', createdOrder.id)
          .maybeSingle();

        const sync = await syncOrderToHolaEntregas(createdOrder.order_id, weekDeliveryDates);
        setOrderConfirmation({
          orderId: createdOrder.order_id,
          invoiceNumber: freshOrder?.order_invoice_number || '',
          sync,
        });
      }
    } catch (err) {
      console.error('Error creating order:', err);
      setError(`Error al crear el pedido. Detalles: ${err instanceof Error ? err.message : 'Error desconocido'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOrder = async () => {
    if (!validateForm()) {
      console.log('Validation failed:', errors);
      return;
    }

    // Check for blocked dish conflicts before proceeding
    const conflicts = selectedCustomer
      ? await detectBlockedDishConflicts(orderItems, selectedWeeks, selectedCustomer, supabase)
      : [];
    if (conflicts.length > 0) {
      setBlockedDishConflicts(conflicts);
      setShowBlockedWarningModal(true);
      return;
    }

    await executeCreateOrder();
  };

  const handleBlockedWarningContinue = async () => {
    setShowBlockedWarningModal(false);
    await executeCreateOrder();
  };

  // Calculate current step for progress indicator
  const getCurrentStep = () => {
    if (!selectedCustomer) return 1;
    if (selectedWeeks.length === 0) return 2;
    if (orderItems.length === 0) return 3;
    if (!selectedDeliveryOption || !selectedBankAccount) return 4;
    return 5;
  };

  const currentStep = getCurrentStep();

  if (orderConfirmation) {
    const syncFailed = !orderConfirmation.sync.skipped &&
      orderConfirmation.sync.results.some(r => !r.success);
    const syncSuccess = !orderConfirmation.sync.skipped &&
      orderConfirmation.sync.results.length > 0 &&
      orderConfirmation.sync.results.every(r => r.success);

    return (
      <div className="min-h-full bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 w-full max-w-lg p-8">
          <div className="flex flex-col items-center text-center mb-8">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 font-poppins">Pedido creado</h1>
            <p className="text-gray-500 mt-1 text-sm">El pedido fue registrado exitosamente</p>
          </div>

          <div className="space-y-3 mb-8">
            {orderConfirmation.orderId && (
              <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                <span className="text-sm text-gray-500">No. Pedido</span>
                <span className="text-sm font-semibold text-gray-900">{orderConfirmation.orderId}</span>
              </div>
            )}
            {orderConfirmation.invoiceNumber && (
              <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                <span className="text-sm text-gray-500">Factura</span>
                <span className="text-sm font-semibold text-gray-900">{orderConfirmation.invoiceNumber}</span>
              </div>
            )}

            {/* Hola Entregas sync status */}
            <div className="bg-gray-50 rounded-xl px-4 py-3">
              <div className="flex items-center gap-2 mb-2">
                <Truck className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-500">Sincronización con Hola Entregas</span>
              </div>
              {orderConfirmation.sync.skipped ? (
                <p className="text-xs text-gray-400 pl-6">No configurado — sincronización omitida</p>
              ) : orderConfirmation.sync.results.length === 0 ? (
                <p className="text-xs text-gray-400 pl-6">Sin fechas de entrega para sincronizar</p>
              ) : (
                <div className="space-y-1.5 pl-6">
                  {orderConfirmation.sync.results.map((r, i) => (
                    <div key={i} className="flex items-center gap-2">
                      {r.success ? (
                        <CheckCircle className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                      )}
                      <span className="text-xs text-gray-700">{r.date}</span>
                      {!r.success && r.error && (
                        <span className="text-xs text-red-500 truncate">{r.error}</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {syncFailed && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-6 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-red-700">
                Algunas fechas no se sincronizaron con Hola Entregas. El pedido fue creado correctamente — puedes reintentarlo desde la sección de Envíos.
              </p>
            </div>
          )}

          <button
            onClick={() => navigate('/pedidos')}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gray-900 text-white rounded-xl hover:bg-gray-800 transition-colors text-sm font-medium"
          >
            Ver pedidos
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-8">
        <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={handleBackClick}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              aria-label="Volver a Pedidos"
              title="Volver a Pedidos"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center space-x-3">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 font-poppins">
                  Nuevo Pedido
                </h1>
                <p className="text-sm sm:text-base text-gray-600 mt-1">
                  Crear un nuevo pedido paso a paso
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ marginLeft: '2%', marginRight: '2%' }}>
        <div className="w-full">
          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-3 lg:px-4 py-3 rounded-xl flex items-center space-x-2 mx-1 lg:mx-0">
              <AlertCircle className="w-5 h-5" />
              <span className="text-sm lg:text-base">{error}</span>
            </div>
          )}

          {/* Progress Indicator */}
          <div className="hidden sm:block mb-6 sm:mb-8">
            <div className="flex items-center justify-between sm:space-x-2">
              <div className="flex items-center space-x-1 sm:space-x-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  currentStep >= 1 ? 'bg-primary-500 text-white' : 'bg-gray-300 text-gray-500'
                }`}>
                  1
                </div>
                <span className={`text-xs font-medium hidden lg:block ${
                  currentStep >= 1 ? 'text-primary-600' : 'text-gray-500'
                }`}>Información Básica</span>
                <span className={`text-xs font-medium lg:hidden ${
                  currentStep >= 1 ? 'text-primary-600' : 'text-gray-500'
                }`}>Info</span>
              </div>
              <div className="flex-1 h-px bg-gray-300 mx-1"></div>
              <div className="flex items-center space-x-1 sm:space-x-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  currentStep >= 2 ? 'bg-primary-500 text-white' : 'bg-gray-300 text-gray-500'
                }`}>
                  2
                </div>
                <span className={`text-xs font-medium hidden lg:block ${
                  currentStep >= 2 ? 'text-primary-600' : 'text-gray-500'
                }`}>Selección de Semanas</span>
                <span className={`text-xs font-medium lg:hidden ${
                  currentStep >= 2 ? 'text-primary-600' : 'text-gray-500'
                }`}>Semanas</span>
              </div>
              <div className="flex-1 h-px bg-gray-300 mx-1"></div>
              <div className="flex items-center space-x-1 sm:space-x-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  currentStep >= 3 ? 'bg-primary-500 text-white' : 'bg-gray-300 text-gray-500'
                }`}>
                  3
                </div>
                <span className={`text-xs font-medium hidden lg:block ${
                  currentStep >= 3 ? 'text-primary-600' : 'text-gray-500'
                }`}>Planificación de Menú</span>
                <span className={`text-xs font-medium lg:hidden ${
                  currentStep >= 3 ? 'text-primary-600' : 'text-gray-500'
                }`}>Menú</span>
              </div>
              <div className="flex-1 h-px bg-gray-300 mx-1"></div>
              <div className="flex items-center space-x-1 sm:space-x-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  currentStep >= 4 ? 'bg-primary-500 text-white' : 'bg-gray-300 text-gray-500'
                }`}>
                  4
                </div>
                <span className={`text-xs font-medium hidden lg:block ${
                  currentStep >= 4 ? 'text-primary-600' : 'text-gray-500'
                }`}>Resumen del Pedido</span>
                <span className={`text-xs font-medium lg:hidden ${
                  currentStep >= 4 ? 'text-primary-600' : 'text-gray-500'
                }`}>Resumen</span>
              </div>
              <div className="flex-1 h-px bg-gray-300 mx-1"></div>
              <div className="flex items-center space-x-1 sm:space-x-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  currentStep >= 5 ? 'bg-primary-500 text-white' : 'bg-gray-300 text-gray-500'
                }`}>
                  5
                </div>
                <span className={`text-xs font-medium hidden lg:block ${
                  currentStep >= 5 ? 'text-primary-600' : 'text-gray-500'
                }`}>Ticket de venta</span>
                <span className={`text-xs font-medium lg:hidden ${
                  currentStep >= 5 ? 'text-primary-600' : 'text-gray-500'
                }`}>Ticket</span>
              </div>
            </div>
          </div>

          {/* Form Sections */}
          <div className="space-y-8">
            {/* Section 1: Basic Information with Bank Account */}
            <div className="bg-white rounded-2xl shadow-lg p-2 sm:p-4 md:p-6 lg:p-8">
              <div className="flex items-center space-x-3 mb-6">
                <div className="bg-primary-100 p-2 rounded-lg">
                  <ShoppingCart className="w-5 h-5 text-primary-600" />
                </div>
                <h2 className="text-xl font-semibold text-gray-900 font-poppins">
                  Información Básica
                </h2>
              </div>

              <div className="space-y-6">
                {/* Customer Selection and Restrictions */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div>
                    <CustomerSearchDropdown
                      selectedCustomer={selectedCustomer}
                      onCustomerSelect={handleCustomerSelect}
                      error={errors.customer_id}
                      disabled={loading}
                      required={true}
                    />
                  </div>
                  {selectedCustomer && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Restricciones Alimentarias
                      </label>
                      <CustomerRestrictionsDisplay
                        restrictionNames={restrictionNames}
                        loading={loadingRestrictions}
                      />
                    </div>
                  )}
                </div>

                {/* Bank Account and Payment Status Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* NEW: Bank Account Selection */}
                  <div>
                    <BankAccountSelector
                      selectedAccount={selectedBankAccount}
                      onAccountSelect={handleBankAccountSelect}
                      error={errors.bank_account}
                      disabled={loading}
                      required={true}
                    />
                  </div>

                  {/* Payment Status Toggle */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Estado de Pago
                    </label>
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                      <div>
                        <label htmlFor="payment_status" className="text-sm font-medium text-gray-700">
                          Pagado
                        </label>
                        <p className="text-xs text-gray-500 mt-1">
                          Marcar como pagado si el cliente ya realizó el pago
                        </p>
                      </div>
                      <button
                        type="button"
                        id="payment_status"
                        onClick={() => !loading && handlePaymentStatusChange(!isPaid)}
                        disabled={loading}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                          isPaid ? 'bg-success-600' : 'bg-gray-300'
                        }`}
                        aria-pressed={isPaid}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            isPaid ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Payment Date (shown only when isPaid is true) */}
                    {isPaid && (
                      <div className="mt-4">
                        <label htmlFor="payment_date" className="block text-sm font-medium text-gray-700 mb-2">
                          Fecha de Pago *
                        </label>
                        <input
                          type="date"
                          id="payment_date"
                          value={paymentDate}
                          onChange={(e) => setPaymentDate(e.target.value)}
                          disabled={loading}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                          max={new Date().toISOString().split('T')[0]}
                        />
                        <p className="mt-1 text-xs text-gray-500">
                          Esta fecha se usa para todos los cálculos contables
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Order Notes */}
                <div>
                  <label htmlFor="order_notes" className="block text-sm font-medium text-gray-700 mb-2">
                    Notas del Pedido
                  </label>
                  <textarea
                    id="order_notes"
                    value={orderNotes}
                    onChange={(e) => handleOrderNotesChange(e.target.value)}
                    disabled={loading}
                    maxLength={500}
                    rows={3}
                    className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-50 disabled:cursor-not-allowed resize-none ${
                      errors.order_notes ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="Instrucciones especiales, preferencias del cliente, etc."
                  />
                  {errors.order_notes && (
                    <p className="mt-1 text-sm text-red-600">{errors.order_notes}</p>
                  )}
                  <p className="mt-1 text-xs text-gray-500">
                    {orderNotes.length}/500 caracteres
                  </p>
                </div>
              </div>
            </div>

            {/* Section 2: Week Management */}
            <WeekManagementSection
              selectedWeeks={selectedWeeks}
              activeWeek={activeWeek}
              selectedDeliveryOption={selectedDeliveryOption}
              weekDeliveryDates={weekDeliveryDates}
              onWeeksChange={handleWeeksChange}
              onWeekSelect={handleWeekSelect}
              onDeliveryOptionSelect={handleDeliveryOptionSelect}
              onWeekDeliveryDateChange={handleWeekDeliveryDateChange}
              errors={errors}
              disabled={loading}
            />

            {/* Section 3: Menu Planning */}
            {selectedWeeks.length > 0 && (
              <MenuPlanningSection
                selectedWeeks={selectedWeeks}
                activeWeek={activeWeek}
                selectedPlan={selectedPlan}
                selectedCustomer={selectedCustomer}
                selectedFamilyMemberId={selectedFamilyMemberId}
                onPlanSelect={handlePlanSelect}
                onFamilyMemberSelect={handleFamilyMemberSelect}
                onAddToOrder={handleAddToOrder}
                onRemoveFromOrder={handleRemoveOrderItem}
                orderItems={orderItems}
                errors={errors}
                disabled={loading}
              />
            )}

            {/* Section 4: Order Summary */}
            {orderItems.length > 0 && (
              <OrderSummary
                orderItems={orderItems}
                selectedDeliveryOption={selectedDeliveryOption}
                appliedDiscounts={appliedDiscountsWithAmounts}
                couponDiscountAmount={couponDiscountAmount}
                appliedCoupon={appliedCoupon}
                customDiscountAmount={customDiscountAmount}
                onRemoveItem={handleRemoveOrderItem}
                disabled={loading}
              />
            )}

            {/* Section 5: Invoice Generation */}
            {orderItems.length > 0 && selectedDeliveryOption && selectedBankAccount && (
              <div className="space-y-6">
                <InvoiceGenerationSection
                  orderItems={orderItems}
                  selectedDeliveryOption={selectedDeliveryOption}
                  appliedDiscounts={appliedDiscountsWithAmounts.map(d => d.discount)}
                  totalDiscountAmount={appliedDiscountsWithAmounts.reduce((sum, d) => sum + d.amount, 0)}
                  couponDiscountAmount={couponDiscountAmount}
                  customDiscountAmount={customDiscountAmount}
                  disabled={loading}
                />

                {/* First Order Banner */}
                {isFirstOrderCustomer && (
                  <div className="bg-green-50 border border-green-200 rounded-2xl p-4 flex items-start space-x-3">
                    <div className="bg-green-100 p-2 rounded-lg flex-shrink-0">
                      <Tag className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-green-800">Primer pedido del cliente</p>
                      <p className="text-sm text-green-700 mt-0.5">
                        Se aplicó automáticamente el cupón <span className="font-mono font-bold">PRIMERPEDIDO</span> con 15% de descuento.
                      </p>
                    </div>
                  </div>
                )}

                {/* Coupon Section */}
                <div className="bg-white rounded-2xl shadow-lg p-2 sm:p-4 md:p-6 lg:p-8">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="bg-red-50 p-2 rounded-lg">
                      <Tag className="w-5 h-5 text-red-500" />
                    </div>
                    <h2 className="text-xl font-semibold text-gray-900 font-poppins">
                      Cupón de Descuento
                    </h2>
                  </div>

                  <CouponInput
                    onApplyCoupon={handleApplyCoupon}
                    onRemoveCoupon={handleRemoveCoupon}
                    appliedCoupon={appliedCoupon}
                    couponDiscountAmount={couponDiscountAmount}
                    orderTotal={(() => {
                      const itemsTotal = orderItems.reduce((total, item) => {
                        if (BILLABLE_MEAL_TYPES.includes(item.meal_type as any)) {
                          return total + (item.meal_plan_price * item.quantity);
                        }
                        return total;
                      }, 0);
                      const totalPlanDiscounts = appliedDiscountsWithAmounts.reduce((sum, d) => sum + d.amount, 0);
                      const deliveryPrice = selectedDeliveryOption?.delivery_options_price || 0;
                      const priceBreakdown = calculatePriceBreakdown(
                        itemsTotal,
                        totalPlanDiscounts,
                        deliveryPrice,
                        0,
                        0,
                        16
                      );
                      return priceBreakdown.totalBeforeCustomDiscount;
                    })()}
                    disabled={loading}
                    validating={validatingCoupon}
                    error={couponError}
                  />
                </div>

                {/* Custom Discount Section */}
                <div className="bg-white rounded-2xl shadow-lg p-2 sm:p-4 md:p-6 lg:p-8">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="bg-yellow-100 p-2 rounded-lg">
                       <DollarSign className="w-5 h-5 text-yellow-600" />
                    </div>
                    <h2 className="text-xl font-semibold text-gray-900 font-poppins">
                      Descuento Personalizado
                    </h2>
                  </div>

                  <CustomDiscountInput
                    onApplyDiscount={handleApplyCustomDiscount}
                    disabled={loading}
                    currentDiscount={customDiscountAmount}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="mt-8 bg-white rounded-2xl shadow-lg p-2 sm:p-4 md:p-6 lg:p-8 mx-1 lg:mx-0">
            <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
              <button
                type="button"
                onClick={handleBackClick}
                className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
                disabled={loading}
              >
                Cancelar
              </button>
              
              <button
                onClick={handleCreateOrder}
                disabled={loading || !selectedCustomer || selectedWeeks.length === 0 || orderItems.length === 0 || !selectedDeliveryOption || !selectedBankAccount}
                className="flex-1 bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creando Pedido...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Crear Pedido
                  </>
                )}
              </button>
            </div>
            
            {/* Form Validation Summary */}
            {Object.keys(errors).length > 0 && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl">
                <p className="text-sm text-red-800 font-medium mb-2">
                  Por favor corrige los siguientes errores:
                </p>
                <ul className="text-sm text-red-700 space-y-1">
                  {Object.entries(errors).map(([field, message]) => (
                    <li key={field} className="flex items-center space-x-2">
                      <span className="w-1 h-1 bg-red-500 rounded-full"></span>
                      <span>{message}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      <BlockedDishWarningModal
        isOpen={showBlockedWarningModal}
        conflicts={blockedDishConflicts}
        onGoBack={() => setShowBlockedWarningModal(false)}
        onContinue={handleBlockedWarningContinue}
        loading={loading}
      />
    </div>
  );
};

export default NuevoPedido;