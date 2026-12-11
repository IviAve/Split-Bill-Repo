// import AppHeader from "@/components/AppHeader";
// import { BillProvider } from "@/context/BillContext";
// import { ThemeProvider } from "@/theme/ThemeProvider";
// import { Stack } from "expo-router";
// import { View } from "react-native";

// export default function RootLayout() {
//   return (
//     <ThemeProvider>
//       <BillProvider>
//         <View style={{ flex: 1 }}>
//           <AppHeader />

//           <Stack
//             screenOptions={{
//               headerShown: false,
//             }}
//           />
//         </View>
//       </BillProvider>
//     </ThemeProvider>
//   );
// }



import AppHeader from "@/components/AppHeader";
import { BillProvider } from "@/context/BillContext";
import { ThemeProvider } from "@/theme/ThemeProvider";
import { useTheme } from "@/theme/useTheme";
import { Stack } from "expo-router";
import {
  ImageBackground,
  StatusBar,
  StyleSheet,
} from "react-native";

function RootContent() {
  const { isDark } = useTheme();

  const backgroundImage = isDark
    ? require("../../assets/background/bg-dark.png")
    : require("../../assets/background/bg-light.png");

  return (
    <ImageBackground
      source={backgroundImage}
      style={styles.container}
      resizeMode="cover"
    >
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor="transparent"
        translucent
      />

      <AppHeader />

      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: "transparent",
          },
        }}
      />
    </ImageBackground>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <BillProvider>
        <RootContent />
      </BillProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
