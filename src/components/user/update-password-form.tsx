'use client';

import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { getPasswordStrength } from '@/helpers/get-pwd-strength';
import { usePasswordVisibility } from '@/hooks/shared/use-password-visibility';
import { authClient } from '@/lib/auth-client';
import { updatePasswordSchema } from '@/lib/validations';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { PasswordStrengthMeter } from '../auth/password-strength-meter';
import { TogglePasswordVisibility } from '../auth/toggle-password-visibility';
import { SubmitButton } from '../shared/submit-button';

export default function UpdatePasswordForm() {
  const session = authClient.useSession();

  const {
    isPasswordVisible,
    togglePasswordVisibility,
    isNewPasswordVisible,
    toggleNewPasswordVisibility,
  } = usePasswordVisibility();

  const form = useForm<z.infer<typeof updatePasswordSchema>>({
    resolver: zodResolver(updatePasswordSchema),
    mode: 'onChange',
    defaultValues: {
      currentPassword: '',
      newPassword: '',
    },
  });

  const newPasswordValue = form.watch('newPassword');

  const strength = useMemo(() => getPasswordStrength(newPasswordValue), [newPasswordValue]);

  const {
    mutate: changePasswordMutation,
    isPending: isLoading,
    error,
  } = useMutation({
    mutationFn: async (data: z.infer<typeof updatePasswordSchema>) => {
      const { error } = await authClient.changePassword({
        newPassword: data.newPassword,
        currentPassword: data.currentPassword,
        revokeOtherSessions: true,
      });
      if (error) {
        throw error;
      }
    },
    onSuccess: () => {
      form.reset({
        currentPassword: '',
        newPassword: '',
      });
      toast.success('Password updated successfully');
      session.refetch();
    },
  });

  const onSubmit = async (data: z.infer<typeof updatePasswordSchema>) => {
    changePasswordMutation(data);
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      {error && <FieldError className="text-red-500" errors={[error]} />}

      <FieldGroup>
        <Controller
          name="currentPassword"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Current Password</FieldLabel>
              <div className="relative">
                <Input
                  {...field}
                  id={field.name}
                  aria-invalid={fieldState.invalid}
                  placeholder="Current Password"
                  autoComplete="current-password"
                  type={isPasswordVisible ? 'text' : 'password'}
                />
                <TogglePasswordVisibility
                  isVisible={isPasswordVisible}
                  onClick={togglePasswordVisibility}
                />
              </div>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="newPassword"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>New Password</FieldLabel>
              <div className="relative">
                <Input
                  {...field}
                  id={field.name}
                  aria-invalid={fieldState.invalid}
                  placeholder="New Password"
                  autoComplete="new-password"
                  type={isNewPasswordVisible ? 'text' : 'password'}
                />

                <TogglePasswordVisibility
                  isVisible={isNewPasswordVisible}
                  onClick={toggleNewPasswordVisibility}
                />
              </div>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}

              {/* Password strength meter */}
              {newPasswordValue && <PasswordStrengthMeter strength={strength} />}
            </Field>
          )}
        />
        <SubmitButton
          isLoading={isLoading}
          label="Update Password"
          loadingLabel="Updating Password..."
          disabled={
            isLoading || !form.formState.isValid || !form.formState.isDirty || strength.score < 2
          }
        />
      </FieldGroup>
    </form>
  );
}
