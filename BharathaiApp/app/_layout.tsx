// app/_layout.tsx
import { Stack } from 'expo-router';

export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="mainpage" />
      <Stack.Screen name="signup" />
      <Stack.Screen name="password" />
    </Stack>
  );
}
