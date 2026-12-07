import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../../../components';
import { Sheet } from '../../../components/motion';
import { useAppSession } from '../../../navigation/devSession';
import { colors, space, text } from '../../../theme';

export function SignOutSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { signOut } = useAppSession();
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const dismiss = () => {
    if (pending.current) return;
    setFailed(false);
    onClose();
  };

  const confirm = async () => {
    if (!visible || pending.current) return;
    pending.current = true;
    setBusy(true);
    setFailed(false);
    try {
      await signOut();
      onClose();
    } catch {
      setFailed(true);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  return (
    <Sheet
      visible={visible}
      title="Đăng xuất?"
      onClose={dismiss}
      dismissable={!busy}
      style={styles.sheet}
    >
      <Text style={styles.description}>
        Bạn có chắc muốn đăng xuất khỏi OfficeHours?
      </Text>
      {failed && (
        <Text accessibilityRole="alert" style={styles.error}>
          Không thể đăng xuất. Vui lòng thử lại.
        </Text>
      )}
      <View style={styles.actions}>
        <Button
          title="Hủy"
          variant="ghost"
          onPress={dismiss}
          disabled={busy}
          testID="sign-out-cancel"
          style={styles.action}
        />
        <Button
          title="Đăng xuất"
          accessibilityLabel="Xác nhận đăng xuất"
          variant="ghost"
          onPress={confirm}
          loading={busy}
          testID="sign-out-confirm"
          style={[styles.action, styles.confirm]}
          textStyle={styles.error}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  sheet: { gap: space.md },
  description: text.sub,
  error: { color: colors.err },
  actions: { flexDirection: 'row', gap: space.sm },
  action: { flex: 1, paddingHorizontal: space.sm },
  confirm: { borderColor: colors.err },
});
