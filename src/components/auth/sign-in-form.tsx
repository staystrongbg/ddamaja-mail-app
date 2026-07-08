'use client';

import { usePasswordVisibility } from '@/hooks/shared/use-password-visibility';
import { useRedirect } from '@/hooks/shared/use-redirect';
import { authClient } from '@/lib/auth-client';
import { signInSchema } from '@/lib/validations';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import z from 'zod';

import { SubmitButton } from '../shared/submit-button';
import { Button } from '../ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '../ui/field';
import { Input } from '../ui/input';
import { ForgotPasswordDialog } from './forgot-password-dialog';
import { TogglePasswordVisibility } from './toggle-password-visibility';

export const SignInForm = () => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { isPasswordVisible, togglePasswordVisibility } = usePasswordVisibility();
  const { redirect } = useRedirect();

  const isSocialSignInEnabled = false; //remove when social sign in is implemented

  const form = useForm<z.infer<typeof signInSchema>>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const {
    mutate: signInMutation,
    isPending: isLoading,
    error,
  } = useMutation({
    mutationFn: async (data: z.infer<typeof signInSchema>) => {
      const { error } = await authClient.signIn.email({
        email: data.email,
        password: data.password,
      });
      if (error) {
        throw error;
      }
    },
    onSuccess: () => {
      form.reset();
      router.push(redirect || '/');
    },
  });

  const onSubmit = (data: z.infer<typeof signInSchema>) => {
    signInMutation(data);
  };
  return (
    <>
      <form id="sign-in-form" onSubmit={form.handleSubmit(onSubmit)}>
        <FieldGroup>
          {error && <FieldError className="text-red-500" errors={[error]} />}

          <Controller
            name="email"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  {...field}
                  id="email"
                  aria-invalid={fieldState.invalid}
                  placeholder="Enter your email"
                />
                {fieldState.invalid && (
                  <FieldError className="text-red-500" errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          <Controller
            name="password"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <div className="flex items-baseline justify-between">
                  <FieldLabel htmlFor="password">Password</FieldLabel>
                  <p className="text-xs">
                    Forgot Password?{' '}
                    <Link href="#" onClick={() => setOpen(true)} className="text-blue-500">
                      Click here
                    </Link>
                  </p>
                </div>

                <div className="relative flex items-center">
                  <Input
                    {...field}
                    id="password"
                    type={isPasswordVisible ? 'text' : 'password'}
                    aria-invalid={fieldState.invalid}
                    placeholder="Enter your password"
                    autoComplete="off"
                  />
                  <TogglePasswordVisibility
                    isVisible={isPasswordVisible}
                    onClick={togglePasswordVisibility}
                  />
                </div>

                {fieldState.invalid && (
                  <FieldError className="text-red-500" errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
          <SubmitButton
            variant={'outline'}
            label="Sign In"
            loadingLabel="Signing in..."
            isLoading={isLoading}
            disabled={isLoading}
          />
        </FieldGroup>
      </form>
      <div className="mt-2 flex items-center justify-center p-2">
        <p className="text-sm">Sign in with</p>
        <Button
          className="cursor-pointer"
          type="button"
          variant={'ghost'}
          disabled={!isSocialSignInEnabled}
          onClick={() => authClient.signIn.social({ provider: 'google' })}
        >
          <svg
            role="img"
            fill="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <title>Google</title>
            <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
          </svg>
          Google
        </Button>

        <Button
          className="cursor-pointer"
          type="button"
          variant={'ghost'}
          disabled={!isSocialSignInEnabled}
          onClick={() => authClient.signIn.social({ provider: 'github' })}
        >
          <svg
            role="img"
            fill="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <title>GitHub</title>
            <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
          </svg>
          GitHub
        </Button>
      </div>
      <ForgotPasswordDialog open={open} onOpen={setOpen} />
    </>
  );
};
