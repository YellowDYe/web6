import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Loader as Loader2, CircleAlert as AlertCircle, ShoppingCart, DollarSign, CircleCheck as CheckCircle, Circle as XCircle, Truck } from 'lucide-react';
import { CustomerWithDetails } from '../types/customer';
import { SelectedWeek } from '../types/week';
import { MealPlan } from '../types/mealPlan';
import { DeliveryOption } from '../types/deliveryOption';
import { BankAccount } from '../types/bankAccount';
import { PendingOrderItem, BILLABLE_MEAL_TYPES } from '../types/orderMenu';
import { UpdateOrderData, OrderWithDetails } from '../types/order';
import { Discount } from '../types/discount';
import { orderService } from '../services/orderService';
import { customerService } from '../services/customerService';
import { weekService } from '../services/weekService';
import { mealPlanService } from '../services/mealPlanService';
import { deliveryOptionService } from '../services/deliveryOptionService';
import { bankAccountService } from '../services/bankAccountService';
import { discountService } from '../services/discountService';
import { invoiceService } from '../services/invoiceService';
import { supabase } from '../config/supabase';
import { calculatePriceBreakdown } from '../utils/priceCalculations';
import { syncOrderToHolaEntregas, AutoSyncResult } from '../utils/holaEntregasAutoSync';
import BlockedDishWarningModal, { BlockedDishConflict } from '../components/orders/BlockedDishWarningModal';
import { detectBlockedDishConflicts } from '../utils/blockedDishUtils';
import BasicInformationSection from '../components/orders/BasicInformationSection';
import WeekManagementSection from '../components/orders/WeekManagementSection';
import MenuPlanningSection from '../components/orders/MenuPlanningSection';
import OrderSummary, { DiscountWithAmount } from '../components/orders/OrderSummary';
import InvoiceGenerationSection from '../components/orders/InvoiceGenerationSection';
import BankAccountSelector from '../components/bankAccounts/BankAccountSelector';
import CustomDiscountInput from '../components/orders/CustomDiscountInput';
import CustomerRestrictionsDisplay from '../components/orders/CustomerRestrictionsDisplay';
import CustomerSearchDropdown from '../components/orders/CustomerSearchDropdown';
import { ingredientService } from '../services/ingredientService';

const EditarPedido: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  
  // Form state - same as NuevoPedido
  const [originalOrder, setOriginalOrder] = useState<OrderWithDetails | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerWithDetails | null>(null);
  const [selectedWeeks, setSelectedWeeks] = useState<SelectedWeek[]>([]);
  const [activeWeek, setActiveWeek] = useState<SelectedWeek | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<MealPlan | null>(null);
  const [selectedDeliveryOption, setSelectedDeliveryOption] = useState<DeliveryOption | null>(null);
  const [selectedBankAccount, setSelectedBankAccount] = useState<BankAccount | null>(null);
  const [originalBankAccount, setOriginalBankAccount] = useState<BankAccount | null>(null);
  const [orderItems, setOrderItems] = useState<PendingOrderItem[]>([]);
  const [availableDiscounts, setAvailableDiscounts] = useState<Discount[]>([]);
  const [appliedDiscountsWithAmounts, setAppliedDiscountsWithAmounts] = useState<DiscountWithAmount[]>([]);
  const [customDiscountAmount, setCustomDiscountAmount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showBlockedWarningModal, setShowBlockedWarningModal] = useState(false);
  const [blockedDishConflicts, setBlockedDishConflicts] = useState<BlockedDishConflict[]>([]);
  const [restrictionNames, setRestrictionNames] = useState<string[]>([]);
  const [loadingRestrictions, setLoadingRestrictions] = useState(false);

  // Order basic info - same as NuevoPedido
  const [weekDeliveryDates, setWeekDeliveryDates] = useState<Record<string, string>>({});
  const [orderNotes, setOrderNotes] = useState('');
  const [isPaid, setIsPaid] = useState(false);
  const [paymentDate, setPaymentDate] = useState<string>('');
  const [syncNotification, setSyncNotification] = useState<AutoSyncResult | null>(null);

  // Load order data on component mount
  useEffect(() => {
    if (id) {
      loadOrderData(id);
    }
  }, [id]);

  // Load available discounts on component mount
  useEffect(() => {
    loadDiscounts();
  }, []);

  // Recalculate discount when order items change
  useEffect(() => {
    calculateAndApplyDiscounts();
  }, [orderItems, availableDiscounts]);

  const loadDiscounts = async () => {
    try {
      const discounts = await discountService.getDiscounts();
      // Filter for plan-specific discount names
      const relevantDiscounts = discounts.filter(discount => {
        const name = discount.discount_name;
        return (
          name.includes('Balance') || 
          name.includes('Fitness') || 
          name.includes('Low Carb')
        ) && (
          name.includes('10 platillos') ||
          name.includes('20 platillos') ||
          name.includes('36 platillos') ||
          name.includes('40 platillos')
        );
      });
      setAvailableDiscounts(relevantDiscounts);
    } catch (err) {
      console.error('Error loading discounts:', err);
    }
  };

  const loadOrderData = async (orderId: string) => {
    try {
      setDataLoading(true);
      setError(null);

      // Get order with complete details
      const orderDetails = await orderService.getOrderWithDetails(orderId);
      if (!orderDetails) {
        setError('Pedido no encontrado');
        return;
      }

      setOriginalOrder(orderDetails);

      // Set basic order information
      setOrderNotes(orderDetails.order_notes || '');
      setIsPaid(orderDetails.order_status === 'completed');

      // Load customer data
      const customer = await customerService.getCustomerByHumanReadableId(orderDetails.customer_id);
      if (customer) {
        const customerWithDetails: CustomerWithDetails = {
          ...customer,
          full_name: `${customer.customer_name} ${customer.customer_lastname}`,
          full_address: `${customer.customer_street} ${customer.customer_street_number}, ${customer.customer_colonia}, ${customer.customer_delegacion}`
        };
        setSelectedCustomer(customerWithDetails);

        if (customer.customer_restrictions && customer.customer_restrictions.length > 0) {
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
      }

      // Load weeks data
      const weeksData: SelectedWeek[] = await Promise.all(
        orderDetails.weeks.map(async (orderWeek, index) => {
          const week = await weekService.getWeekByWeekId(orderWeek.week_id);
          if (week) {
            const weekWithDetails = await weekService.getWeeks().then(weeks =>
              weeks.find(w => w.week_id === week.week_id)
            );

            // Generate unique tempId using order_week_id (always present) with fallback to index
            const uniqueTempId = `existing_week_${orderWeek.order_week_id || `${orderWeek.week_id}_${index}`}`;

            return {
              week: weekWithDetails || { ...week, menu_name: 'Sin menú' },
              tempId: uniqueTempId
            };
          }
          return null;
        })
      );

      const validWeeks = weeksData.filter(w => w !== null) as SelectedWeek[];
      setSelectedWeeks(validWeeks);
      
      // Set delivery dates for all weeks after loading them
      const deliveryDatesMap: Record<string, string> = {};
      orderDetails.weeks.forEach(orderWeek => {
        if (orderWeek.delivery_date && orderWeek.week_id) {
          deliveryDatesMap[orderWeek.week_id] = orderWeek.delivery_date;
        }
      });
      setWeekDeliveryDates(deliveryDatesMap);
      
      // Set first week as active
      if (validWeeks.length > 0) {
        setActiveWeek(validWeeks[0]);
      }

      // Convert menu items to pending order items
      const pendingItems: PendingOrderItem[] = orderDetails.menuItems.map((item, index) => {
        // Find the order week that matches this menu item
        const orderWeek = orderDetails.weeks.find(ow => ow.order_week_id === item.order_week_id);

        // Find the corresponding week details
        const weekDetails = validWeeks.find(w => w.week.week_id === orderWeek?.week_id);

        // Generate unique tempId using multiple identifiers with fallback
        const uniqueTempId = item.tempId ||
          `existing_item_${item.order_week_id}_${item.day_of_week}_${item.meal_type}_${index}`;

        return {
          tempId: uniqueTempId,
          order_week_id: item.order_week_id,
          meal_plans_id: item.meal_plans_id,
          meal_type: item.meal_type,
          day_of_week: item.day_of_week,
          quantity: item.quantity,
          meal_plan_name: item.meal_plan_name || 'Plan no encontrado',
          meal_plan_price: item.meal_plan_price || 0,
          recipe_name: item.recipe_name,
          week_name: weekDetails?.week.week_name || 'Semana desconocida',
          week_id: orderWeek?.week_id || ''
        };
      });

      setOrderItems(pendingItems);

      // Load meal plan if items exist
      if (pendingItems.length > 0) {
        const firstItem = pendingItems[0];
        const mealPlan = await mealPlanService.getPlans().then(plans =>
          plans.find(p => p.meal_plans_id === firstItem.meal_plans_id)
        );
        setSelectedPlan(mealPlan || null);
      }

      // Load delivery option and bank account from invoice
      const invoice = await invoiceService.getInvoiceByOrderId(orderDetails.order_id);

      // Track if we successfully loaded from invoice
      let loadedBankAccount: BankAccount | null = null;
      let loadedDeliveryOption: DeliveryOption | null = null;

      if (invoice) {
        // Load custom discount amount from invoice
        if (invoice.custom_discount_amount) {
          setCustomDiscountAmount(invoice.custom_discount_amount);
        }

        // Load payment date from invoice
        if (invoice.payment_date) {
          setPaymentDate(invoice.payment_date);
        }

        // Load bank account from invoice
        if (invoice.bank_account_id) {
          try {
            const bankAccount = await bankAccountService.getAccountByAccountId(invoice.bank_account_id);

            if (bankAccount) {
              loadedBankAccount = bankAccount;
              setSelectedBankAccount(bankAccount);
              setOriginalBankAccount(bankAccount);
            }
          } catch (bankError) {
            console.error('Failed to load bank account from invoice:', bankError);
          }
        }

        // Find delivery option by price (approximate match with IVA consideration)
        if (invoice.delivery_option_price > 0) {
          const deliveryOptions = await deliveryOptionService.getOptions();
          const matchingOption = deliveryOptions.find(option => {
            // Try exact match first
            if (Math.abs(option.delivery_options_price - invoice.delivery_option_price) < 0.01) {
              return true;
            }
            // Try match with IVA removed from option price
            const basePriceFromOption = option.delivery_options_price / 1.16;
            if (Math.abs(basePriceFromOption - invoice.delivery_option_price) < 0.01) {
              return true;
            }
            // Try match with IVA added to invoice price
            const invoicePriceWithIVA = invoice.delivery_option_price * 1.16;
            return Math.abs(option.delivery_options_price - invoicePriceWithIVA) < 0.01;
          });
          if (matchingOption) {
            loadedDeliveryOption = matchingOption;
            setSelectedDeliveryOption(matchingOption);
          }
        }
      }

      // Load defaults only if not loaded from invoice
      if (!loadedDeliveryOption) {
        try {
          const deliveryOptions = await deliveryOptionService.getOptions();
          if (deliveryOptions.length > 0) {
            setSelectedDeliveryOption(deliveryOptions[0]);
          }
        } catch (deliveryError) {
          console.warn('Failed to load default delivery options:', deliveryError);
        }
      }

      if (!loadedBankAccount) {
        try {
          const bankAccounts = await bankAccountService.getAccounts();

          if (bankAccounts.length > 0) {
            setSelectedBankAccount(bankAccounts[0]);
            setOriginalBankAccount(bankAccounts[0]);
          }
        } catch (bankError) {
          console.error('Failed to load default bank accounts:', bankError);
        }
      }

    } catch (err) {
      console.error('Error loading order data:', err);
      setError('Error al cargar los datos del pedido');
    } finally {
      setDataLoading(false);
    }
  };

  // Calculate dishes per plan type - same as NuevoPedido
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

    // Only require delivery option if we have order items
    if (orderItems.length > 0 && !selectedDeliveryOption) {
      newErrors.delivery_option = 'Debe seleccionar una opción de envío';
    }

    // Require bank account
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

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Event handlers - same as NuevoPedido
  const handleCustomerSelect = async (customer: CustomerWithDetails | null) => {
    setSelectedCustomer(customer);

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

  const handleDeliveryOptionSelect = (option: DeliveryOption | null) => {
    setSelectedDeliveryOption(option);
    
    if (option && errors.delivery_option) {
      setErrors(prev => ({
        ...prev,
        delivery_option: ''
      }));
    }
  };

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
        existingItem.week_name === item.week_name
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
          item.week_name === itemToRemove.week_name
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
    const couponDiscountAmount = 0; // Coupons not used in admin edit page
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

  const handleApplyCustomDiscount = (amount: number) => {
    setCustomDiscountAmount(amount);
  };

  const handleBackClick = () => {
    navigate('/pedidos');
  };

  const executeSaveOrder = async () => {
    if (!originalOrder) return;
    try {
      setLoading(true);
      setError(null);

      const invalidItems = orderItems.filter(item =>
        !item.meal_plans_id || !item.week_id || item.quantity <= 0
      );

      if (invalidItems.length > 0) {
        setError(`Error: ${invalidItems.length} platillo(s) no tienen la información completa (plan de comida o semana faltante). Intenta remover y agregar nuevamente los platillos.`);
        setLoading(false);
        return;
      }

      const updateData: UpdateOrderData = {
        customer_id: selectedCustomer!.customer_id,
        order_customer_name: selectedCustomer!.full_name || `${selectedCustomer!.customer_name} ${selectedCustomer!.customer_lastname}`,
        order_customer_email: selectedCustomer!.customer_email,
        order_total_price: calculateOrderTotal(),
        order_status: isPaid ? 'completed' : 'pending',
        order_notes: orderNotes || null
      };

      const totalPlanDiscounts = appliedDiscountsWithAmounts.reduce((sum, d) => sum + d.amount, 0);
      await orderService.updateCompleteOrder(
        originalOrder.id,
        updateData,
        selectedWeeks,
        orderItems,
        weekDeliveryDates,
        selectedDeliveryOption,
        totalPlanDiscounts,
        customDiscountAmount,
        selectedBankAccount,
        isPaid,
        isPaid ? paymentDate : undefined
      );

      // Re-sync with Hola Entregas after update
      const sync = await syncOrderToHolaEntregas(originalOrder.order_id, weekDeliveryDates, true);
      if (!sync.skipped && sync.results.some(r => !r.success)) {
        setSyncNotification(sync);
        // Don't navigate — let user see the failure notification
        return;
      }

      navigate('/pedidos');

    } catch (err) {
      console.error('Error updating order:', err);
      setError(`Error al actualizar el pedido. Detalles: ${err instanceof Error ? err.message : 'Error desconocido'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveOrder = async () => {
    if (!validateForm() || !originalOrder) return;

    const conflicts = selectedCustomer
      ? await detectBlockedDishConflicts(orderItems, selectedWeeks, selectedCustomer, supabase)
      : [];

    if (conflicts.length > 0) {
      setBlockedDishConflicts(conflicts);
      setShowBlockedWarningModal(true);
      return;
    }

    await executeSaveOrder();
  };

  const handleBlockedWarningContinue = async () => {
    setShowBlockedWarningModal(false);
    await executeSaveOrder();
  };
  // Helper function to generate invoice line items
  const generateInvoiceLineItems = (orderItems: PendingOrderItem[]) => {
    const grouped = orderItems
      .filter(item => BILLABLE_MEAL_TYPES.includes(item.meal_type as any))
      .reduce((groups, item) => {
        const key = `${item.week_name}_${item.meal_plans_id}`;
        if (!groups[key]) {
          groups[key] = {
            week_name: item.week_name,
            plan_name: item.meal_plan_name,
            total_dishes: 0,
            subtotal: 0
          };
        }
        groups[key].total_dishes += item.quantity;
        groups[key].subtotal += item.meal_plan_price * item.quantity;
        return groups;
      }, {} as Record<string, any>);

    return Object.values(grouped);
  };

  // Calculate current step for progress indicator - same as NuevoPedido
  const getCurrentStep = () => {
    if (!selectedCustomer) return 1;
    if (selectedWeeks.length === 0) return 2;
    if (orderItems.length === 0) return 3;
    if (!selectedDeliveryOption) return 4;
    return 5;
  };

  if (dataLoading) {
    return (
      <div className="min-h-full bg-gray-50 flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
          <span className="text-gray-600">Cargando datos del pedido...</span>
        </div>
      </div>
    );
  }

  if (!originalOrder) {
    return (
      <div className="min-h-full bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Pedido no encontrado</h2>
          <p className="text-gray-600 mb-4">El pedido que intentas editar no existe o no se pudo cargar.</p>
          <button
            onClick={handleBackClick}
            className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl font-medium transition-colors"
          >
            Volver a Pedidos
          </button>
        </div>
      </div>
    );
  }

  const currentStep = getCurrentStep();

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
                  Editar Pedido
                </h1>
                <p className="text-sm sm:text-base text-gray-600 mt-1">
                  Modificar pedido {originalOrder.order_id}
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

          {/* Hola Entregas sync failure notification */}
          {syncNotification && (
            <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl px-4 py-4 mx-1 lg:mx-0">
              <div className="flex items-start gap-3">
                <Truck className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-amber-800 mb-1">
                    Pedido actualizado — error al sincronizar con Hola Entregas
                  </p>
                  <div className="space-y-1">
                    {syncNotification.results.filter(r => !r.success).map((r, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <XCircle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                        <span className="text-xs text-amber-700">{r.date}: {r.error}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-amber-600 mt-2">
                    Puedes reintentarlo desde la sección de Envíos.
                  </p>
                </div>
                <button
                  onClick={() => navigate('/pedidos')}
                  className="text-xs font-medium text-amber-700 hover:text-amber-900 border border-amber-300 hover:border-amber-400 rounded-lg px-3 py-1.5 transition-colors flex-shrink-0"
                >
                  Ir a pedidos
                </button>
              </div>
            </div>
          )}

          {/* Grouped Order Banner */}
          {originalOrder?.invoice_group_id && (
            <div className="mb-6 bg-indigo-50 border border-indigo-200 text-indigo-700 px-4 py-3 rounded-xl flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span className="text-sm">Este pedido forma parte de un grupo familiar. Los cambios aplican solo a este pedido individual.</span>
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
                {/* Customer Selection */}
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

                {/* Bank Account and Payment Status Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Bank Account Selection */}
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
                selectedFamilyMemberId={null}
                onPlanSelect={handlePlanSelect}
                onFamilyMemberSelect={() => {}}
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
                customDiscountAmount={customDiscountAmount}
                onRemoveItem={handleRemoveOrderItem}
                disabled={loading}
              />
            )}

            {/* Section 5: Invoice Generation */}
            {orderItems.length > 0 && selectedDeliveryOption && selectedBankAccount && (
              <InvoiceGenerationSection
                orderItems={orderItems}
                selectedDeliveryOption={selectedDeliveryOption}
                appliedDiscounts={appliedDiscountsWithAmounts.map(d => d.discount)}
                totalDiscountAmount={appliedDiscountsWithAmounts.reduce((sum, d) => sum + d.amount, 0)}
                customDiscountAmount={customDiscountAmount}
                disabled={loading}
              />
            )}

            {/* Custom Discount Section */}
            {orderItems.length > 0 && selectedDeliveryOption && selectedBankAccount && (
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
                onClick={handleSaveOrder}
                disabled={loading || !selectedCustomer || selectedWeeks.length === 0 || orderItems.length === 0 || !selectedDeliveryOption || !selectedBankAccount}
                className="flex-1 bg-primary-500 hover:bg-primary-600 text-white px-6 py-3 rounded-xl transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Actualizando Pedido...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Guardar Cambios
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

export default EditarPedido;