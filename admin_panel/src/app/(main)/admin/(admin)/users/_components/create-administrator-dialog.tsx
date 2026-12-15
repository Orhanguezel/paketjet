'use client';

import { useState, type FormEvent } from 'react';
import { UserRoundPlus } from 'lucide-react';
import { toast } from 'sonner';
import { useAdminT } from '@/app/(main)/admin/_components/common/use-admin-t';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useAdminCreateAdministratorMutation } from '@/integrations/hooks';

export default function CreateAdministratorDialog({ onCreated }: { onCreated: (email: string) => void }) {
  const t = useAdminT('admin.users.createAdministrator');
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [createAdministrator, { isLoading, reset }] = useAdminCreateAdministratorMutation();

  function closeDialog() {
    setError('');
    setOpen(false);
    reset();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;
    setError('');
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email')).trim().toLowerCase();
    const full_name = String(data.get('full_name')).trim();
    if (full_name.length < 2) {
      setError(t('invalidFields'));
      return;
    }
    try {
      await createAdministrator({ email, full_name, password: String(data.get('password')) }).unwrap();
    } catch (error) {
      const status = error && typeof error === 'object' && 'status' in error ? error.status : undefined;
      setError(t(status === 409 ? 'emailInUse' : status === 400 ? 'invalidFields' : 'failed'));
      return;
    }
    closeDialog();
    toast.success(t('success'));
    onCreated(email);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (next) setOpen(true);
      else if (!isLoading) closeDialog();
    }}>
      <DialogTrigger asChild>
        <Button type="button"><UserRoundPlus data-icon="inline-start" />{t('title')}</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription>{t('description')}</DialogDescription>
        </DialogHeader>
        <form className="flex min-w-0 flex-col gap-4" onSubmit={submit}>
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="new-admin-name">{t('fullName')}</FieldLabel>
              <Input id="new-admin-name" name="full_name" autoComplete="off" required minLength={2} maxLength={100} disabled={isLoading} />
            </Field>
            <Field>
              <FieldLabel htmlFor="new-admin-email">{t('email')}</FieldLabel>
              <Input id="new-admin-email" name="email" type="email" autoComplete="off" required maxLength={255} disabled={isLoading} />
            </Field>
            <Field>
              <FieldLabel htmlFor="new-admin-password">{t('password')}</FieldLabel>
              <Input id="new-admin-password" name="password" type="password" autoComplete="new-password" required minLength={16} maxLength={200} aria-describedby="new-admin-password-hint" disabled={isLoading} />
              <FieldDescription id="new-admin-password-hint">{t('passwordHint')}</FieldDescription>
            </Field>
            {error && <FieldError>{error}</FieldError>}
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeDialog} disabled={isLoading}>{t('cancel')}</Button>
            <Button type="submit" disabled={isLoading}>{t(isLoading ? 'saving' : 'submit')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
