import React from 'react';
import { SafeAreaView, View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { useAppContext } from '../context/AppContext';

// Simple placeholder icons
const SettingsIcon = () => <View style={styles.iconPlaceholder} />;
const HelpIcon = () => <View style={styles.iconPlaceholder} />;
const LogoutIcon = () => <View style={styles.iconPlaceholder} />;

const ProfileScreen = ({ navigation }) => {
  const { setIsAuthenticated } = useAppContext();

  const handleLogout = () => {
    setIsAuthenticated(false);
  };

  const ProfileOption = ({ icon, text, onPress }) => (
    <TouchableOpacity style={styles.optionRow} onPress={onPress}>
      {icon}
      <Text style={styles.optionText}>{text}</Text>
      <Text style={styles.optionChevron}>›</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.headerTitle}>Profile</Text>
      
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

      <View style={styles.optionsContainer}>
        <ProfileOption icon={<SettingsIcon />} text="Settings" />
        <ProfileOption icon={<HelpIcon />} text="Help center" />
        <ProfileOption icon={<LogoutIcon />} text="Log out" onPress={handleLogout} />
      </View>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  headerTitle: { 
    fontSize: 34, 
    fontWeight: 'bold', 
    paddingHorizontal: 20, 
    paddingTop: 50, 
    paddingBottom: 10 
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  profileAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 15,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  profileEmail: {
    fontSize: 14,
    color: '#8A8A8E',
    marginTop: 4,
  },
  threeDots: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#8A8A8E',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 10,
    marginTop: 10,
  },
  statBox: {
    backgroundColor: '#F7F7F7',
    borderRadius: 15,
    padding: 15,
    alignItems: 'center',
    width: '30%',
  },
  statLabel: {
    fontSize: 14,
    color: '#8A8A8E',
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    marginVertical: 5,
  },
  statChange: {
    fontSize: 12,
    color: '#34C759',
  },
  optionsContainer: {
    marginTop: 30,
    paddingHorizontal: 20,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  optionText: {
    fontSize: 17,
    flex: 1,
    marginLeft: 15,
  },
  optionChevron: {
    fontSize: 20,
    color: '#C7C7CC',
  },
  iconPlaceholder: {
    width: 24,
    height: 24,
    backgroundColor: '#EFEFEF',
    borderRadius: 5,
  }
});

export default ProfileScreen;