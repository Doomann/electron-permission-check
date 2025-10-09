import React, { useState, useRef, useEffect } from 'react';

const App: React.FC = () => {
  const [cameraPermission, setCameraPermission] = useState<'unknown' | 'granted' | 'denied'>('unknown');
  const [micPermission, setMicPermission] = useState<'unknown' | 'granted' | 'denied'>('unknown');
  const [isLoading, setIsLoading] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, [stream]);

  // Set video source when stream changes
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  // SoundMeter class from the article
  const SoundMeter = (audioContext: AudioContext, stream: MediaStream) => {
    const soundMeter = {
      instant: 0,
      slow: 0,
      clip: 0,
      context: audioContext,
      source: audioContext.createMediaStreamSource(stream),
      analyser: audioContext.createAnalyser(),
      dataArray: new Uint8Array(0),
      stop: () => {
        soundMeter.source.disconnect();
      }
    };
    
    soundMeter.analyser.fftSize = 2048;
    soundMeter.source.connect(soundMeter.analyser);
    soundMeter.dataArray = new Uint8Array(soundMeter.analyser.frequencyBinCount);
    
    return soundMeter;
  };

  // Audio monitoring using the working approach
  const startAudioMonitoring = (stream: MediaStream) => {
    try {
      // Stop existing monitoring
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
      
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const soundMeter = SoundMeter(audioContext, stream);
      
      audioContextRef.current = audioContext;
      (window as any).soundMeter = soundMeter;
      
      const updateVolume = () => {
        if (soundMeter && soundMeter.analyser) {
          soundMeter.analyser.getByteFrequencyData(soundMeter.dataArray);
          let sum = 0;
          for (let i = 0; i < soundMeter.dataArray.length; i++) {
            sum += soundMeter.dataArray[i];
          }
          const average = sum / soundMeter.dataArray.length;
          const instant = average / 255;
          setAudioLevel(instant * 200); // Scale to 0-200 like in the article
        }
      };
      
      // Update every 50ms like in the article
      const intervalId = setInterval(updateVolume, 50);
      
      // Store interval ID for cleanup
      (window as any).volumeInterval = intervalId;
    } catch (error) {
      console.error('Audio monitoring error:', error);
    }
  };

  // Request camera permission only
  const requestCamera = async () => {
    setIsLoading(true);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
      setStream(mediaStream);
      setCameraPermission('granted');
    } catch (error) {
      console.error('Camera permission denied:', error);
      setCameraPermission('denied');
    } finally {
      setIsLoading(false);
    }
  };

  // Request microphone permission only
  const requestMicrophone = async () => {
    setIsLoading(true);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setStream(mediaStream);
      startAudioMonitoring(mediaStream);
      setMicPermission('granted');
    } catch (error) {
      console.error('Microphone permission denied:', error);
      setMicPermission('denied');
    } finally {
      setIsLoading(false);
    }
  };

  // Request both camera and microphone
  const requestBoth = async () => {
    setIsLoading(true);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setStream(mediaStream);
      startAudioMonitoring(mediaStream);
      setCameraPermission('granted');
      setMicPermission('granted');
    } catch (error) {
      console.error('Camera/microphone permission denied:', error);
      setCameraPermission('denied');
      setMicPermission('denied');
    } finally {
      setIsLoading(false);
    }
  };

  // Stop all streams
  const stopAll = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if ((window as any).soundMeter) {
      (window as any).soundMeter.stop();
    }
    if ((window as any).volumeInterval) {
      clearInterval((window as any).volumeInterval);
    }
    setAudioLevel(0);
    setCameraPermission('unknown');
    setMicPermission('unknown');
  };

  return (
    <div style={{ 
      maxWidth: '800px', 
      margin: '0 auto', 
      padding: '20px', 
      fontFamily: 'Arial, sans-serif' 
    }}>
      <h1 style={{ textAlign: 'center', marginBottom: '30px' }}>
        Camera & Microphone Test
      </h1>
      
      {/* Permission Status */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ 
          padding: '10px', 
          margin: '5px 0', 
          borderRadius: '5px',
          backgroundColor: cameraPermission === 'granted' ? '#d4edda' : 
                          cameraPermission === 'denied' ? '#f8d7da' : '#e2e3e5'
        }}>
          Camera: {cameraPermission === 'granted' ? '✅ Granted' : 
                   cameraPermission === 'denied' ? '❌ Denied' : '❓ Unknown'}
        </div>
        <div style={{ 
          padding: '10px', 
          margin: '5px 0', 
          borderRadius: '5px',
          backgroundColor: micPermission === 'granted' ? '#d4edda' : 
                          micPermission === 'denied' ? '#f8d7da' : '#e2e3e5'
        }}>
          Microphone: {micPermission === 'granted' ? '✅ Granted' : 
                      micPermission === 'denied' ? '❌ Denied' : '❓ Unknown'}
        </div>
      </div>

      {/* Buttons */}
      <div style={{ marginBottom: '20px', textAlign: 'center' }}>
        <button 
          onClick={requestCamera}
          disabled={isLoading}
          style={{ 
            margin: '5px', 
            padding: '10px 20px', 
            fontSize: '16px',
            backgroundColor: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: isLoading ? 'not-allowed' : 'pointer',
            opacity: isLoading ? 0.6 : 1
          }}
        >
          {isLoading ? 'Loading...' : 'Request Camera'}
        </button>
        
        <button 
          onClick={requestMicrophone}
          disabled={isLoading}
          style={{ 
            margin: '5px', 
            padding: '10px 20px', 
            fontSize: '16px',
            backgroundColor: '#28a745',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: isLoading ? 'not-allowed' : 'pointer',
            opacity: isLoading ? 0.6 : 1
          }}
        >
          {isLoading ? 'Loading...' : 'Request Microphone'}
        </button>
        
        <button 
          onClick={requestBoth}
          disabled={isLoading}
          style={{ 
            margin: '5px', 
            padding: '10px 20px', 
            fontSize: '16px',
            backgroundColor: '#6f42c1',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: isLoading ? 'not-allowed' : 'pointer',
            opacity: isLoading ? 0.6 : 1
          }}
        >
          {isLoading ? 'Loading...' : 'Request Both'}
        </button>
        
        <button 
          onClick={stopAll}
          style={{ 
            margin: '5px', 
            padding: '10px 20px', 
            fontSize: '16px',
            backgroundColor: '#dc3545',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          Stop All
        </button>
      </div>

      {/* Camera View */}
      {cameraPermission === 'granted' && (
        <div style={{ marginBottom: '20px', textAlign: 'center' }}>
          <video 
            ref={videoRef}
            autoPlay
            muted
            playsInline
            style={{ 
              width: '100%',
              maxWidth: '640px',
              height: 'auto',
              border: '2px solid #007bff',
              borderRadius: '10px',
              transform: 'scaleX(-1)',
              backgroundColor: '#000'
            }}
          />
          <p style={{ marginTop: '10px', color: '#666' }}>
            Camera Preview (Mirrored)
          </p>
        </div>
      )}

      {/* Microphone Indicator */}
      {micPermission === 'granted' && (
        <div style={{ marginBottom: '20px', textAlign: 'center' }}>
          <h3>Microphone Level</h3>
          <div style={{ 
            width: '100%',
            maxWidth: '400px',
            height: '30px',
            backgroundColor: '#e9ecef',
            borderRadius: '15px',
            margin: '10px auto',
            overflow: 'hidden',
            border: '2px solid #28a745'
          }}>
            <div style={{ 
              height: '100%',
              width: `${Math.min((audioLevel / 200) * 100, 100)}%`,
              backgroundColor: audioLevel > 10 ? '#28a745' : '#6c757d',
              transition: 'width 0.1s ease',
              borderRadius: '13px'
            }} />
          </div>
          <p style={{ color: '#666' }}>
            Level: {Math.round(audioLevel)} / 200
          </p>
          <p style={{ color: '#999', fontSize: '12px' }}>
            Speak into your microphone to see the level change
          </p>
          <button 
            onClick={() => {
              if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
                audioContextRef.current.resume();
              }
            }}
            style={{
              marginTop: '10px',
              padding: '5px 15px',
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer'
            }}
          >
            Start Audio Monitoring
          </button>
        </div>
      )}

      {/* Instructions */}
      <div style={{ 
        marginTop: '30px', 
        padding: '20px', 
        backgroundColor: '#f8f9fa', 
        borderRadius: '10px',
        textAlign: 'center'
      }}>
        <h3>Instructions:</h3>
        <p>1. Click "Request Camera" to test camera only</p>
        <p>2. Click "Request Microphone" to test microphone only</p>
        <p>3. Click "Request Both" to test camera and microphone together</p>
        <p>4. Click "Stop All" to stop all streams</p>
        <p>5. You should see yourself in the camera view and microphone levels</p>
      </div>
    </div>
  );
};

export default App;