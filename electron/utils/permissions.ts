import { shell, systemPreferences } from 'electron';

export const checkMicrophonePermission = async () => {
  try {
    const status = systemPreferences.getMediaAccessStatus('microphone');
    console.log('Microphone permission status:', status);
    
    if (status === 'granted') {
      console.log('Microphone permission already granted');
      return true;
    }
    
    if (process.platform === 'darwin') {
      console.log('Requesting microphone permission...');
      const microPhoneGranted = await systemPreferences.askForMediaAccess('microphone');
      console.log('Microphone permission granted:', microPhoneGranted);
      
      if (!microPhoneGranted) {
        console.log('Opening microphone settings...');
        shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone');
      }
      return microPhoneGranted;
    } else if (process.platform === 'win32') {
      shell.openExternal('ms-settings:privacy-microphone');
    }
    return false;
  } catch (error) {
    console.error('Error checking microphone permission:', error);
    return false;
  }
};

export const checkCameraPermission = async () => {
  try {
    const status = systemPreferences.getMediaAccessStatus('camera');
    console.log('Camera permission status:', status);
    
    if (status === 'granted') {
      console.log('Camera permission already granted');
      return true;
    }
    
    if (process.platform === 'darwin') {
      console.log('Requesting camera permission...');
      const cameraGranted = await systemPreferences.askForMediaAccess('camera');
      console.log('Camera permission granted:', cameraGranted);
      
      if (!cameraGranted) {
        console.log('Opening camera settings...');
        shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_Camera');
      }
      return cameraGranted;
    } else if (process.platform === 'win32') {
      shell.openExternal('ms-settings:privacy-webcam');
    }
    return false;
  } catch (error) {
    console.error('Error checking camera permission:', error);
    return false;
  }
};