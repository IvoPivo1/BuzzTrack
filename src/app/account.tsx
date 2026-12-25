import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import {
  confirmEmail, confirmReset, requestReset, resendConfirmation, setPassword as savePassword, signIn, signUp, type AuthResult,
} from '@/cloud/auth';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { IconButton } from '@/components/ui/IconButton';
import { Sheet } from '@/components/ui/Sheet';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { emailError, passwordError } from '@/domain/credentials';
import { goBack } from '@/navigation';
import { useAppData } from '@/state/AppData';
import { useToast } from '@/state/Toast';
import { haptics } from '@/theme/haptics';
import { space } from '@/theme/tokens';

type Step = 'create' | 'sign-in' | 'confirm' | 'forgot' | 'reset';

const TITLES: Record<Step, string> = {
  create: 'Create account', 'sign-in': 'Sign in', confirm: 'Check your email', forgot: 'Reset password', reset: 'New password',
};
const ACTIONS: Record<Step, [idle: string, busy: string]> = {
  create: ['Create account', 'Creating account…'],
  'sign-in': ['Sign in', 'Signing in…'],
  confirm: ['Confirm', 'Confirming…'],
  forgot: ['Send code', 'Sending…'],
  reset: ['Save password', 'Saving…'],
};

/** Creating an account, signing in, confirming an email address and resetting a password. */
export default function AccountScreen() {
  const params = useLocalSearchParams<{ step?: string }>();
  const { entries, hasSampleData } = useAppData();
  const { showToast } = useToast();
  const [step, setStep] = useState<Step>(params.step === 'create' ? 'create' : 'sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  /** The reset code works once, so a second try must not send it again. */
  const [codeUsed, setCodeUsed] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; code?: string; form?: string }>({});

  const address = email.trim().toLowerCase();
  const ownDrinks = entries.filter((e) => !e.isSample).length;

  /** What was wrong no longer applies once the person starts correcting it. */
  const editing = (set: (value: string) => void) => (value: string) => {
    setErrors({});
    set(value);
  };
  const go = (next: Step) => {
    setErrors({});
    setCode('');
    setCodeUsed(false);
    if (next === 'reset') setPassword('');
    setStep(next);
  };
  const finish = (text: string) => {
    haptics.success();
    showToast({ text, detail: address });
    goBack();
  };

  const run = async (action: () => Promise<AuthResult>, onDone: () => void) => {
    if (busy) return;
    setErrors({});
    setBusy(true);
    const result = await action();
    setBusy(false);
    if (result.ok) onDone();
    else if (result.code === 'email_not_confirmed') go('confirm');
    else setErrors({ form: result.message });
  };

  const submit = () => {
    const found = {
      email: step === 'create' || step === 'sign-in' || step === 'forgot' ? emailError(address) : undefined,
      password:
        step === 'create' || step === 'reset' ? passwordError(password)
        : step === 'sign-in' && !password ? 'Enter your password'
        : undefined,
      code: (step === 'confirm' || (step === 'reset' && !codeUsed)) && !code ? 'Enter the code from the email' : undefined,
    };
    if (found.email || found.password || found.code) {
      setErrors(found);
      return;
    }
    if (step === 'create') {
      let needsEmail = false;
      void run(
        async () => {
          const result = await signUp(address, password);
          needsEmail = result.needsEmail ?? false;
          return result;
        },
        () => (needsEmail ? go('confirm') : finish('Account created')),
      );
    } else if (step === 'sign-in') void run(() => signIn(address, password), () => finish('Signed in'));
    else if (step === 'confirm') void run(() => confirmEmail(address, code), () => finish('Account created'));
    else if (step === 'forgot') void run(() => requestReset(address), () => go('reset'));
    else {
      void run(
        async () => {
          if (!codeUsed) {
            const checked = await confirmReset(address, code);
            if (!checked.ok) return checked;
            setCodeUsed(true);
          }
          return savePassword(password);
        },
        () => finish('Password changed'),
      );
    }
  };

  const [idle, working] = ACTIONS[step];
  const asksEmail = step === 'create' || step === 'sign-in' || step === 'forgot';
  const asksPassword = step === 'create' || step === 'sign-in' || step === 'reset';
  const asksCode = step === 'confirm' || (step === 'reset' && !codeUsed);

  return (
    <Sheet title={TITLES[step]} footer={<Button label={busy ? working : idle} disabled={busy} onPress={submit} />}>
      <Text tone="textMuted">
        {step === 'create' ? 'Your drinks and collection stay safe if you lose this phone, and show up on every phone you sign in on.' : null}
        {step === 'sign-in' ? 'Get your drinks and collection back on this phone.' : null}
        {step === 'confirm' ? `We sent an email to ${address}. Type the code from it here.` : null}
        {step === 'forgot' ? "Enter your email and we'll send you a code." : null}
        {step === 'reset' ? `If ${address} has an account, an email with a code is on its way.` : null}
      </Text>

      <View style={{ gap: space.lg }}>
        {asksEmail ? (
          <Field
            label="Email" value={email} onChangeText={editing(setEmail)} error={errors.email} placeholder="you@example.com"
            keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="username"
            maxLength={254} returnKeyType={asksPassword ? 'next' : 'go'} onSubmitEditing={asksPassword ? undefined : submit}
          />
        ) : null}
        {asksCode ? (
          <Field
            label="Code" value={code} onChangeText={editing((value) => setCode(value.replace(/\D/g, '')))} error={errors.code}
            keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={10}
            onSubmitEditing={asksPassword ? undefined : submit}
          />
        ) : null}
        {asksPassword ? (
          <Field
            label={step === 'reset' ? 'New password' : 'Password'} value={password} onChangeText={editing(setPassword)} error={errors.password}
            hint={step === 'sign-in' ? undefined : 'At least 8 characters'}
            secureTextEntry={!visible} autoCapitalize="none" autoCorrect={false} maxLength={72}
            autoComplete={step === 'sign-in' ? 'current-password' : 'new-password'}
            textContentType={step === 'sign-in' ? 'password' : 'newPassword'}
            returnKeyType="go" onSubmitEditing={submit}
            trailing={
              <IconButton
                icon={visible ? 'eye-off-outline' : 'eye-outline'} label={visible ? 'Hide password' : 'Show password'}
                background="transparent" onPress={() => setVisible((v) => !v)}
              />
            }
          />
        ) : null}
        {errors.form ? (
          <Text tone="danger" accessibilityLiveRegion="assertive">
            {errors.form}
          </Text>
        ) : null}
      </View>

      {step === 'create' || step === 'sign-in' ? (
        <Text variant="small" tone="textMuted">
          {[
            ownDrinks > 0 ? 'The drinks you already logged on this phone move into the account.' : null,
            hasSampleData ? 'Sample drinks are removed when you sign in.' : null,
            step === 'create' ? 'The account stores your email, your drinks and your settings. You can delete it at any time from your profile.' : null,
          ].filter(Boolean).join(' ')}
        </Text>
      ) : null}

      <View style={{ gap: space.lg, alignItems: 'flex-start' }}>
        {step === 'create' ? <Link label="I already have an account" onPress={() => go('sign-in')} /> : null}
        {step === 'sign-in' ? (
          <>
            <Link label="I forgot my password" onPress={() => go('forgot')} />
            <Link label="Create an account instead" onPress={() => go('create')} />
          </>
        ) : null}
        {step === 'confirm' ? (
          <>
            <Link
              label="I tapped a link in the email instead"
              onPress={() =>
                run(async () => {
                  const result = await signIn(address, password);
                  return result.ok || result.code !== 'email_not_confirmed'
                    ? result
                    : { ok: false, message: "That email isn't confirmed yet. Open the link in it first." };
                }, () => finish('Account created'))
              }
            />
            <Link label="Send a new email" onPress={() => run(() => resendConfirmation(address), () => showToast({ text: 'Email sent', detail: address }))} />
          </>
        ) : null}
        {step === 'forgot' || step === 'reset' ? <Link label="Back to sign in" onPress={() => go('sign-in')} /> : null}
      </View>
    </Sheet>
  );
}

function Link({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Tappable accessibilityRole="button" hitSlop={10} onPress={onPress}>
      <Text variant="strong" tone="accent">
        {label}
      </Text>
    </Tappable>
  );
}
