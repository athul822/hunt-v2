import { Host, List, ListItem, Switch } from "@expo/ui";
import { StatusBar } from "expo-status-bar";
import { useSettings } from "@/contexts/SettingsContext";
import { useAuthStore } from "@/stores/authStore";
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from "react-native";

export default function Settings() {
  const { occlusionEnabled, setOcclusionEnabled, occlusionSupported } =
    useSettings();
  const { user, profile, signOut } = useAuthStore();

  const occlusionUnsupported = occlusionSupported === false;

  const handleSignOut = () => {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Sign Out", style: "destructive", onPress: () => signOut() }
      ]
    );
  };

  return (
    <>
      <StatusBar style="auto" />
      <Host style={{ flex: 1 }} useViewportSizeMeasurement>
        <ScrollView style={styles.container}>
          {profile && (
            <View style={styles.profileSection}>
              <View style={styles.avatar}>
                <Text style={[styles.avatarText, profile.avatar_url ? { fontSize: 44 } : null]}>
                  {profile.avatar_url || (profile.display_name ? profile.display_name[0].toUpperCase() : "?")}
                </Text>
              </View>
              <Text style={styles.displayName}>{profile.display_name || "Explorer"}</Text>
              <Text style={styles.username}>@{profile.username}</Text>
              <Text style={styles.email}>{user?.email}</Text>
            </View>
          )}

          <View style={styles.sectionHeaderContainer}>
            <Text style={styles.sectionHeader}>AR SETTINGS</Text>
          </View>

          <List>
            <ListItem
              supportingText={
                occlusionUnsupported
                  ? "Depth-based occlusion is not supported on this device"
                  : "Enable depth-based occlusion for AR objects"
              }
              trailing={
                <Switch
                  value={occlusionEnabled}
                  onValueChange={setOcclusionEnabled}
                  disabled={occlusionUnsupported}
                />
              }
            >
              Occlusion
            </ListItem>
          </List>

          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
              <Text style={styles.signOutButtonText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </Host>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  profileSection: {
    alignItems: "center",
    paddingVertical: 32,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
    backgroundColor: "#F9F9F9",
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#FF6B35",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  displayName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1C1C1E",
  },
  username: {
    fontSize: 14,
    color: "#FF6B35",
    marginTop: 2,
    fontWeight: "600",
  },
  email: {
    fontSize: 12,
    color: "#8E8E93",
    marginTop: 4,
  },
  sectionHeaderContainer: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 8,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#8E8E93",
    letterSpacing: 0.5,
  },
  buttonContainer: {
    paddingHorizontal: 16,
    marginTop: 48,
    marginBottom: 40,
  },
  signOutButton: {
    height: 50,
    backgroundColor: "#FF3B30",
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#FF3B30",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  signOutButtonText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
});
