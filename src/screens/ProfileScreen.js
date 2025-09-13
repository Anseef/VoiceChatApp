import React from 'react';
import { SafeAreaView, View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { useAppContext } from '../context/AppContext';

const SettingsIcon = () => <View style={styles.iconPlaceholder} />;
const HelpIcon = () => <View style={styles.iconPlaceholder} />;
const LogoutIcon = () => <View style={styles.iconPlaceholder} />;

const ProfileScreen = () => {
  const { setIsAuthenticated } = useAppContext();
  const handleLogout = () => setIsAuthenticated(false);

  const ProfileOption = ({ icon, text, onPress }) => (
    <TouchableOpacity style={styles.optionRow} onPress={onPress}>
      {icon}
      <Text style={styles.optionText}>{text}</Text>
      <Text style={styles.optionChevron}>›</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.headerBar}>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      {/* Profile Card */}
      <View style={styles.profileCard}>
        <Image source={{ uri: 'https://placehold.co/100x100/E6E6E6/000?text=KW' }} style={styles.profileAvatar} />
        <View style={styles.profileInfo}>
          <Text style={styles.profileName}>Kadin Workman</Text>
          <Text style={styles.profileEmail}>kadinworkman@gmail.com</Text>
        </View>
        <TouchableOpacity>
          <Text style={styles.threeDots}>...</Text>
        </TouchableOpacity>
      </View>

      {/* Options */}
      <View style={styles.optionsContainer}>
        <ProfileOption icon={<SettingsIcon />} text="Settings" />
        <ProfileOption icon={<HelpIcon />} text="Help center" />
        <ProfileOption icon={<LogoutIcon />} text="Log out" onPress={handleLogout} />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },

  headerBar: { paddingHorizontal: 20, paddingTop: 50, paddingBottom: 15, backgroundColor: '#fff' },
  headerTitle: { fontSize: 32, fontWeight: 'bold' },

  profileCard: { flexDirection: 'row', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  profileAvatar: { width: 60, height: 60, borderRadius: 30, marginRight: 15 },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 18, fontWeight: 'bold' },
  profileEmail: { fontSize: 14, color: '#8A8A8E', marginTop: 4 },
  threeDots: { fontSize: 24, fontWeight: 'bold', color: '#8A8A8E' },

  optionsContainer: { marginTop: 20, paddingHorizontal: 20 },
  optionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  optionText: { fontSize: 17, flex: 1, marginLeft: 15 },
  optionChevron: { fontSize: 20, color: '#C7C7CC' },
  iconPlaceholder: { width: 24, height: 24, backgroundColor: '#EFEFEF', borderRadius: 5 },
});

export default ProfileScreen;
