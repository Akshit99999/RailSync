'use client';

import { useState, useCallback, useRef } from 'react';

/**
 * Reusable Form Validation Hook
 * Demonstrates: Controlled input state, validation strategies, touched/dirty tracking, submit handling.
 */
export function useFormValidation(initialValues, validate) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const valuesRef = useRef(values);

  // Update values + validation together. Reading the latest values from a ref
  // avoids calling setErrors inside a setValues updater (a render-phase update).
  const applyValues = useCallback((nextValues) => {
    valuesRef.current = nextValues;
    setValues(nextValues);
    if (validate) setErrors(validate(nextValues));
  }, [validate]);

  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    const val = type === 'checkbox' ? checked : value;
    applyValues({ ...valuesRef.current, [name]: val });
  }, [applyValues]);

  const setFieldValue = useCallback((name, value) => {
    applyValues({ ...valuesRef.current, [name]: value });
    setTouched((prev) => ({ ...prev, [name]: true }));
  }, [applyValues]);

  const handleBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    if (validate) {
      setErrors(validate(values));
    }
  }, [validate, values]);

  const handleSubmit = useCallback((onSubmit) => async (e) => {
    if (e && e.preventDefault) e.preventDefault();

    // Mark all fields touched
    const allTouched = Object.keys(values).reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {});
    setTouched(allTouched);

    const validationErrors = validate ? validate(values) : {};
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length === 0) {
      setIsSubmitting(true);
      try {
        await onSubmit(values);
      } finally {
        setIsSubmitting(false);
      }
    }
  }, [validate, values]);

  const resetForm = useCallback(() => {
    valuesRef.current = initialValues;
    setValues(initialValues);
    setErrors({});
    setTouched({});
    setIsSubmitting(false);
  }, [initialValues]);

  return {
    values,
    errors,
    touched,
    isSubmitting,
    handleChange,
    setFieldValue,
    handleBlur,
    handleSubmit,
    resetForm,
    isValid: Object.keys(errors).length === 0,
  };
}
