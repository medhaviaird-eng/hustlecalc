"use client";

import { useState, useCallback, useMemo } from "react";
import { ZodSchema, ZodError } from "zod";

/**
 * Hook for field-level validation with Zod
 */
export function useFieldValidation<T extends object>(
  schema: ZodSchema<T>,
  fieldName: keyof T
) {
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validate = useCallback(
    (formData: Partial<T>) => {
      // Only validate after field has been touched
      if (!touched) return null;

      try {
        schema.parse(formData);
        setError(null);
        return null;
      } catch (e) {
        if (e instanceof ZodError) {
          const fieldError = e.issues.find(
            (err) => err.path[0] === fieldName
          );
          const message = fieldError?.message ?? null;
          setError(message);
          return message;
        }
        return null;
      }
    },
    [schema, fieldName, touched]
  );

  const onBlur = useCallback(() => {
    setTouched(true);
  }, []);

  const reset = useCallback(() => {
    setTouched(false);
    setError(null);
  }, []);

  return { error, touched, validate, onBlur, reset };
}

/**
 * Hook for form-level validation with Zod
 */
export function useFormValidation<T extends object>(
  schema: ZodSchema<T>,
  initialValues?: Partial<T>
) {
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [submitted, setSubmitted] = useState(false);

  const validate = useCallback(
    (data: T): boolean => {
      try {
        schema.parse(data);
        setErrors({});
        return true;
      } catch (e) {
        if (e instanceof ZodError) {
          const errorMap: Record<string, string | null> = {};
          (e.issues as unknown[]).forEach((err: unknown) => {
            const e2 = err as { path: unknown[]; message: string };
            const key = String(e2.path[0]);
            if (!errorMap[key]) {
              errorMap[key] = e2.message;
            }
          });
          setErrors(errorMap);
          return false;
        }
        return false;
      }
    },
    [schema]
  );

  const validateField = useCallback(
    (fieldName: string, value: unknown, allData: T): string | null => {
      try {
        // Create partial object with the field
        const partialData = { ...allData, [fieldName]: value };
        schema.parse(partialData);
        setErrors((prev) => ({ ...prev, [fieldName]: null }));
        return null;
      } catch (e) {
        if (e instanceof ZodError) {
          const fieldError = e.issues.find(
            (err) => String(err.path[0]) === fieldName
          );
          const message = fieldError?.message ?? null;
          setErrors((prev) => ({ ...prev, [fieldName]: message }));
          return message ?? null;
        }
        return null;
      }
    },
    [schema]
  );

  const getFieldError = useCallback(
    (fieldName: string): string | undefined => {
      return errors[fieldName] ?? undefined;
    },
    [errors]
  );

  const clearErrors = useCallback(() => {
    setErrors({});
  }, []);

  const onSubmit = useCallback(
    (handleSubmit: (data: T) => void) => {
      return (data: T) => {
        setSubmitted(true);
        const isValid = validate(data);
        if (isValid) {
          handleSubmit(data);
        }
      };
    },
    [validate]
  );

  const hasErrors = useMemo(() => {
    return Object.values(errors).some((e) => e !== null);
  }, [errors]);

  return {
    errors,
    hasErrors,
    submitted,
    validate,
    validateField,
    getFieldError,
    clearErrors,
    onSubmit,
    reset: () => {
      setSubmitted(false);
      setErrors({});
    },
  };
}