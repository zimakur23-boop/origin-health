import React, { useState, useEffect } from 'react';
import HomeScreen from './screens/HomeScreen';
import RecordsScreen from './screens/RecordsScreen';
import ShareScreen from './screens/ShareScreen';
import ProfileScreen from './screens/ProfileScreen';
import EmergencyScreen from './screens/EmergencyScreen';
import VisitTabScreen from './screens/VisitTabScreen';
import HospitalsScreen from './screens/HospitalsScreen';
import AppointmentsScreen from './screens/AppointmentsScreen';
import PaymentsScreen from './screens/PaymentsScreen';
import NotificationsScreen from './screens/NotificationsScreen';
import HelpScreen from './screens/HelpScreen';
import ProfileEditScreen from './screens/ProfileEditScreen';
import HealthDetailScreen from './screens/HealthDetailScreen';
import DocumentUploadScreen from './screens/DocumentUploadScreen';
import SearchScreen from './screens/SearchScreen';
import AccessLogsScreen from './screens/AccessLogsScreen';
import MedicationScreen from './screens/MedicationScreen';
import OriginOnboardingScreen from './screens/OriginOnboardingScreen';
import OriginUpgradeScreen from './screens/OriginUpgradeScreen';
import ClinicalCasesScreen from './screens/ClinicalCasesScreen';
import PatientTimelineScreen from './screens/PatientTimelineScreen';
import SupportDashboardScreen from './screens/SupportDashboardScreen';
import UpgradeScreen from './screens/UpgradeScreen';
import InviteScreen from './screens/InviteScreen';
import RevenueDashboardScreen from './screens/RevenueDashboardScreen';
import MaternalHealthScreen from './screens/MaternalHealthScreen';
import BottomNav from './components/BottomNav';
import DesktopSidebar from './components/DesktopSidebar';
import Header from './components/Header';
import { patientData } from './data/store';
import sessionTrackingService from './services/sessionTrackingService';

function App() {
  const [currentScreen, setCurrentScreen] = useState('home');
  const [showEmergency, setShowEmergency] = useState(false);
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [selectedHealthCategory, setSelectedHealthCategory] = useState(null);
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024);
  const [showNotifications, setShowNotifications] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [originIdentity, setOriginIdentity] = useState(() => {
    // Check if user has an Origin identity
    const stored = localStorage.getItem('origin_identity');
    return stored ? JSON.parse(stored) : null;
  });
  const [showOnboarding, setShowOnboarding] = useState(() => {
    return !localStorage.getItem('origin_identity');
  });

  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleNavigate = (screen) => {
    setCurrentScreen(screen);
    setSelectedVisit(null);
    setSelectedHealthCategory(null);
    setShowNotifications(false);
  };

  const handleVisitSelect = (visit) => {
    setSelectedVisit(visit);
    setCurrentScreen('visit-tab');
  };

  const handleHealthCategorySelect = (category) => {
    setSelectedHealthCategory(category);
    setCurrentScreen('health-detail');
  };

  const handleDocumentSave = (documentData) => {
    setDocuments(prev => [documentData, ...prev]);
    setCurrentScreen('records');
  };

  const handleNotificationClick = () => {
    if (isDesktop) {
      setShowNotifications(!showNotifications);
    } else {
      setCurrentScreen('notifications');
    }
  };

  const renderScreen = () => {
    // Visit Tab Detail
    if (selectedVisit && currentScreen === 'visit-tab') {
      return (
        <VisitTabScreen 
          visit={selectedVisit} 
          onBack={() => {
            setSelectedVisit(null);
            setCurrentScreen('home');
          }}
          isDesktop={isDesktop}
        />
      );
    }

    switch (currentScreen) {
      case 'home':
        return (
          <HomeScreen 
            onEmergencyClick={() => setShowEmergency(true)}
            onVisitSelect={handleVisitSelect}
            onNavigate={handleNavigate}
            isDesktop={isDesktop}
          />
        );
      case 'records':
        return <RecordsScreen 
          isDesktop={isDesktop} 
          onBack={() => setCurrentScreen('home')}
          documents={documents}
          onUploadClick={() => setCurrentScreen('document-upload')}
        />;
      case 'share':
        return <ShareScreen isDesktop={isDesktop} onBack={() => setCurrentScreen('home')} />;
      case 'profile':
        return <ProfileScreen isDesktop={isDesktop} onBack={() => setCurrentScreen('home')} onNavigate={handleNavigate} />;
      case 'profile-edit':
        return (
          <ProfileEditScreen 
            isDesktop={isDesktop} 
            onBack={() => setCurrentScreen('profile')}
            onSave={() => setCurrentScreen('profile')}
          />
        );
      case 'hospitals':
        return (
          <HospitalsScreen 
            isDesktop={isDesktop} 
            onBack={() => setCurrentScreen('home')}
          />
        );
      case 'appointments':
        return (
          <AppointmentsScreen 
            isDesktop={isDesktop} 
            onBack={() => setCurrentScreen('home')}
          />
        );
      case 'payments':
        return (
          <PaymentsScreen 
            isDesktop={isDesktop} 
            onBack={() => setCurrentScreen('home')}
          />
        );
      case 'notifications':
        return (
          <NotificationsScreen 
            isDesktop={isDesktop} 
            onBack={() => setCurrentScreen('home')}
          />
        );
      case 'help':
        return (
          <HelpScreen 
            isDesktop={isDesktop} 
            onBack={() => setCurrentScreen('home')}
          />
        );
      case 'health-detail':
        return (
          <HealthDetailScreen 
            category={selectedHealthCategory}
            isDesktop={isDesktop}
            onBack={() => setCurrentScreen('home')}
            onBookAppointment={(hospital, dept) => {
              setCurrentScreen('appointments');
            }}
          />
        );
      case 'document-upload':
        return (
          <DocumentUploadScreen 
            isDesktop={isDesktop}
            onBack={() => setCurrentScreen('records')}
            onSave={handleDocumentSave}
          />
        );
      case 'search':
        return (
          <SearchScreen 
            isDesktop={isDesktop}
            onBack={() => setCurrentScreen('home')}
            documents={documents}
          />
        );
      case 'access-logs':
        return (
          <AccessLogsScreen 
            isDesktop={isDesktop}
            onBack={() => setCurrentScreen('profile')}
          />
        );
      case 'medications':
        return (
          <MedicationScreen 
            isDesktop={isDesktop}
            onBack={() => setCurrentScreen('home')}
          />
        );
      case 'origin-onboarding':
        return (
          <OriginOnboardingScreen 
            isDesktop={isDesktop}
            onComplete={(identity) => {
              setOriginIdentity(identity);
              setShowOnboarding(false);
              setCurrentScreen('home');
            }}
          />
        );
      case 'origin-upgrade':
        return (
          <OriginUpgradeScreen 
            isDesktop={isDesktop}
            currentIdentity={originIdentity}
            onBack={() => setCurrentScreen('profile')}
            onComplete={() => setCurrentScreen('home')}
          />
        );
      case 'clinical-cases':
        return (
          <ClinicalCasesScreen 
            isDesktop={isDesktop}
            onBack={() => setCurrentScreen('home')}
          />
        );
      case 'patient-timeline':
        return (
          <PatientTimelineScreen 
            isDesktop={isDesktop}
            onBack={() => setCurrentScreen('home')}
            onNavigate={handleNavigate}
          />
        );
      case 'support-dashboard':
        return (
          <SupportDashboardScreen 
            isDesktop={isDesktop}
          />
        );
      case 'upgrade':
        return (
          <UpgradeScreen 
            isDesktop={isDesktop}
            onBack={() => setCurrentScreen('profile')}
            onUpgrade={(tier) => {
              localStorage.setItem('origin_subscription_tier', tier);
              localStorage.setItem('origin_subscription_date', new Date().toISOString());
            }}
          />
        );
      case 'invite':
        return (
          <InviteScreen 
            isDesktop={isDesktop}
            onBack={() => setCurrentScreen('profile')}
            currentUser={patientData.profile}
          />
        );
      case 'revenue-dashboard':
        return <RevenueDashboardScreen onNavigate={setCurrentScreen} />;
      case 'maternal-health':
        return <MaternalHealthScreen onNavigate={setCurrentScreen} />;
      default:
        return (
          <HomeScreen 
            onEmergencyClick={() => setShowEmergency(true)}
            onVisitSelect={handleVisitSelect}
            onNavigate={handleNavigate}
            onHealthCategorySelect={handleHealthCategorySelect}
            isDesktop={isDesktop}
          />
        );
    }
  };

  // Redirect to onboarding if no identity
  if (showOnboarding && currentScreen !== 'origin-onboarding') {
    setCurrentScreen('origin-onboarding');
  }

  // Track page views for cross-device session tracking
  useEffect(() => {
    const email = localStorage.getItem('origin_backup_email');
    sessionTrackingService.recordTouchpoint('page_view', {
      screen: currentScreen,
      isDesktop,
      timestamp: new Date().toISOString()
    }, email);
  }, [currentScreen, isDesktop]);

  // Desktop Layout
  if (isDesktop) {
    return (
      <div className="app-container">
        {currentScreen === 'origin-onboarding' || currentScreen === 'origin-upgrade' ? (
          renderScreen()
        ) : showEmergency ? (
          <EmergencyScreen onClose={() => setShowEmergency(false)} />
        ) : (
          <>
            <DesktopSidebar 
              currentScreen={currentScreen}
              onNavigate={handleNavigate}
              profile={patientData.profile}
              visitTabs={patientData.visitTabs}
              onVisitSelect={handleVisitSelect}
            />
            <div className="desktop-main">
              <div className="relative">
                <Header 
                  title={getScreenTitle(currentScreen)}
                  isDesktop={true}
                  notificationCount={patientData.notifications.filter(n => !n.read).length}
                  onNotificationClick={handleNotificationClick}
                  onHelpClick={() => setCurrentScreen('help')}
                />
                {showNotifications && (
                  <NotificationsScreen 
                    isDesktop={true}
                    onClose={() => setShowNotifications(false)}
                    onBack={() => {
                      setShowNotifications(false);
                      setCurrentScreen('notifications');
                    }}
                  />
                )}
              </div>
              <div className="desktop-content">
                {renderScreen()}
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  // Mobile Layout - also handle onboarding full screen
  if (currentScreen === 'origin-onboarding' || currentScreen === 'origin-upgrade') {
    return renderScreen();
  }
  return (
    <div className="app-container">
      {showEmergency ? (
        <EmergencyScreen onClose={() => setShowEmergency(false)} />
      ) : (
        <>
          <div className="content-area">
            {renderScreen()}
          </div>
          <BottomNav 
            currentScreen={currentScreen}
            onNavigate={handleNavigate}
          />
        </>
      )}
    </div>
  );
}

function getScreenTitle(screen) {
  const titles = {
    'home': 'Dashboard',
    'records': 'Medical Records',
    'share': 'Share Access',
    'profile': 'Profile & Settings',
    'profile-edit': 'Edit Profile',
    'hospitals': 'Connected Hospitals',
    'appointments': 'Appointments',
    'payments': 'Payments & Bills',
    'notifications': 'Notifications',
    'help': 'Help & Support',
    'health-detail': 'Health Details',
    'document-upload': 'Upload Document',
    'search': 'Smart Search',
    'access-logs': 'Access History',
    'medications': 'Medications',
    'origin-onboarding': 'Create Your Origin',
    'origin-upgrade': 'Upgrade Origin',
    'visit-tab': 'Visit Details',
    'clinical-cases': 'My Clinical Cases',
    'patient-timeline': 'Patient Timeline',
    'support-dashboard': 'Support Dashboard',
    'upgrade': 'Our Mission - Free Forever',
    'invite': 'Spread the Word',
    'revenue-dashboard': 'Revenue Dashboard',
    'maternal-health': 'Maternal Health'
  };
  return titles[screen] || 'ORIGIN';
}

export default App;
