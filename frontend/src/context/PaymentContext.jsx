import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

const PaymentContext = createContext(null);

export function PaymentProvider({ children }) {
  const [payment, setPayment] = useState({ status: null, paymentId: null, preferenceId: null });

  const setPaymentResult = useCallback(({ status, paymentId = null, preferenceId = null }) => {
    setPayment({ status, paymentId, preferenceId });
  }, []);

  const clearPaymentState = useCallback(() => {
    setPayment({ status: null, paymentId: null, preferenceId: null });
  }, []);

  const value = useMemo(() => ({
    payment,
    setPaymentResult,
    clearPaymentState,
    // O estado vindo de query string é apenas visual; a confirmação real deve vir do webhook/backend.
    isConfirmed: false,
  }), [payment, setPaymentResult, clearPaymentState]);

  return <PaymentContext.Provider value={value}>{children}</PaymentContext.Provider>;
}

export function usePayment() {
  const context = useContext(PaymentContext);
  if (!context) throw new Error('usePayment deve ser utilizado dentro de PaymentProvider.');
  return context;
}
