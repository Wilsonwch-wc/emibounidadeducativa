// Utilidades para manejar números de forma segura

export const safeToFixed = (value, decimals = 2) => {
  if (value === null || value === undefined || value === '') {
    return '0.00';
  }
  
  const num = parseFloat(value);
  if (isNaN(num)) {
    return '0.00';
  }
  
  return num.toFixed(decimals);
};

export const safeParseFloat = (value, defaultValue = 0) => {
  if (value === null || value === undefined || value === '') {
    return defaultValue;
  }
  
  const num = parseFloat(value);
  return isNaN(num) ? defaultValue : num;
};

export const formatCurrency = (value, currency = 'Bs') => {
  return `${currency} ${safeToFixed(value)}`;
};
