import {
  Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, router, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { DataProvider } from "@/context/DataContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { LanguageProvider } from "@/context/LanguageContext";

SplashScreen.preventAutoHideAsync();
const queryClient = new QueryClient();

function RootLayoutNav() {
  const { isAuthenticated, isLoading } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (isLoading) return;
    const inAuth = segments[0] === "auth";
    if (!isAuthenticated && !inAuth) router.replace("/auth");
    else if (isAuthenticated && inAuth) router.replace("/");
  }, [isAuthenticated, isLoading, segments]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="auth" />
      <Stack.Screen name="predictions" options={{ headerShown: true, title: "AI Predictions", headerBackTitle: "Back" }} />
      <Stack.Screen name="analytics" options={{ headerShown: true, title: "Analytics", headerBackTitle: "Back" }} />
      <Stack.Screen name="timeline" options={{ headerShown: true, title: "Medical Timeline", headerBackTitle: "Back" }} />
      <Stack.Screen name="settings" options={{ headerShown: true, title: "Settings", headerBackTitle: "Back" }} />
      <Stack.Screen name="intelligence" options={{ headerShown: true, title: "Intelligence Center", headerBackTitle: "Back" }} />
      <Stack.Screen name="goals" options={{ headerShown: true, title: "Health Goals", headerBackTitle: "Back" }} />
      <Stack.Screen name="meals" options={{ headerShown: true, title: "Meal Tracker", headerBackTitle: "Back" }} />
      <Stack.Screen name="weekly-report" options={{ headerShown: true, title: "Weekly Report", headerBackTitle: "Back" }} />
      <Stack.Screen name="qol" options={{ headerShown: true, title: "Quality of Life", headerBackTitle: "Back" }} />
      <Stack.Screen name="coach" options={{ headerShown: true, title: "AI Health Coach", headerBackTitle: "Back" }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
              <ThemeProvider>
                <LanguageProvider>
                  <AuthProvider>
                    <DataProvider>
                      <RootLayoutNav />
                    </DataProvider>
                  </AuthProvider>
                </LanguageProvider>
              </ThemeProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
