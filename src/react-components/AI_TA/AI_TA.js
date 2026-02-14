// ===================================================================
// AI TEACHING ASSISTANT - RAG MODEL INTEGRATION
// ===================================================================
// This chat component now uses a custom RAG (Retrieval-Augmented Generation) model
// instead of ChatGPT for generating responses. The RAG model provides answers
// based on a custom knowledge base running on localhost:5001.
// 
// Key Changes:
// - Backend now routes to RAG model API (mcr_gbg0mjkczwjfsjcv28k3lb)
// - Responses are generated from custom knowledge base
// - Maintains all existing dtalk NPC animation and emotion features
// ===================================================================

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { debounce } from 'lodash';
import 'bootstrap/dist/css/bootstrap.min.css';
import "./style/style.css"
import { FaMicrophone, FaPaperPlane, FaVolumeUp, FaVolumeMute } from 'react-icons/fa';
import { getMessagesFromStorage, saveMessagesToStorage } from './chatstorage';
import { sendToDtalk, sendAudioToDtalk } from "./dtalk-api"

const ChatComponent = ({ onClose }) => {
    const [messages, setMessages] = useState(() => getMessagesFromStorage());
    const [newMessage, setNewMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [voiceEnabled, setVoiceEnabled] = useState(true);
    const [error, setError] = useState(null);
    const [avatarState, setAvatarState] = useState({
        animation: 'Idle',
        facialExpression: 'default'
    });
    
    // Web Speech API states (replacing react-speech-recognition)
    const [isListening, setIsListening] = useState(false);
    const [isPressed, setIsPressed] = useState(false);
    const [isTranscribing, setIsTranscribing] = useState(false);
    const [speechSupported, setSpeechSupported] = useState(false);
    
    const textareaRef = useRef(null);
    const messagesEndRef = useRef(null);
    const speechSynthesis = window.speechSynthesis;
    const recognitionRef = useRef(null);
    const currentTranscriptionRef = useRef(null);

    // Initialize Web Speech API (similar to useSpeech hook)
    useEffect(() => {
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            const recognition = new SpeechRecognition();
            
            recognition.continuous = false;
            recognition.interimResults = false;
            recognition.lang = 'en-US';
            recognition.maxAlternatives = 1;
            
            recognitionRef.current = recognition;
            setSpeechSupported(true);
            
            console.log('Speech Recognition initialized');
        } else {
            console.warn('Speech Recognition not supported in this browser');
            setSpeechSupported(false);
        }
    }, []);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
        }
    }, [newMessage]);

    useEffect(() => {
        saveMessagesToStorage(messages);
    }, [messages]);

    // FIXED: Simplified transcription function that doesn't interfere with subsequent uses
    const transcribeAudio = async () => {
        if (!speechSupported || !recognitionRef.current) {
            console.error("Speech recognition not supported");
            return "";
        }

        return new Promise((resolve, reject) => {
            const recognition = recognitionRef.current;
            
            // Clear any existing event listeners to prevent conflicts
            recognition.onresult = null;
            recognition.onerror = null;
            recognition.onend = null;
            recognition.onstart = null;
            
            let isResolved = false; // Flag to prevent multiple resolutions
            
            const resolveOnce = (value) => {
                if (!isResolved) {
                    isResolved = true;
                    resolve(value);
                }
            };
            
            const rejectOnce = (error) => {
                if (!isResolved) {
                    isResolved = true;
                    reject(error);
                }
            };
            
            recognition.onstart = () => {
                console.log('Speech recognition started');
                setIsListening(true);
            };
            
            recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                console.log('Transcribed:', transcript);
                setIsListening(false);
                resolveOnce(transcript);
            };
            
            recognition.onerror = (event) => {
                console.error('Speech recognition error:', event.error);
                setIsListening(false);
                
                if (event.error === 'no-speech') {
                    resolveOnce(""); // Return empty string instead of error for no speech
                } else {
                    rejectOnce(new Error(`Speech recognition failed: ${event.error}`));
                }
            };
            
            recognition.onend = () => {
                console.log('Speech recognition ended');
                setIsListening(false);
                
                // Only resolve with empty string if not already resolved
                if (!isResolved) {
                    resolveOnce("");
                }
            };
            
            try {
                recognition.start();
            } catch (error) {
                console.error('Error starting speech recognition:', error);
                setIsListening(false);
                rejectOnce(error);
            }
        });
    };

    // FIXED: Modified handleMicPress to clear previous transcript
    const handleMicPress = async () => {
        if (!isLoading && speechSupported && !isPressed && !isListening) {
            console.log('Mic pressed - starting recording');
            setIsPressed(true);
            setIsTranscribing(true);
            
            // FIXED: Clear the input field when starting new recording
            setNewMessage('');
            
            // Store the transcription promise
            currentTranscriptionRef.current = transcribeAudio();
        }
    };

    // FIXED: Modified handleMicRelease to handle transcript replacement properly
    const handleMicRelease = async () => {
        if (isPressed) {
            console.log('Mic released - stopping recording');
            setIsPressed(false);
            
            // Stop recognition immediately
            if (speechSupported && recognitionRef.current && isListening) {
                try {
                    recognitionRef.current.stop();
                } catch (error) {
                    console.error('Error stopping recognition:', error);
                }
            }
            
            try {
                // Wait for the transcription to complete
                if (currentTranscriptionRef.current) {
                    const transcript = await currentTranscriptionRef.current;
                    setIsTranscribing(false);
                    
                    console.log('Received transcript:', transcript);
                    
                    if (transcript && transcript.trim()) {
                        // FIXED: Replace the entire message with new transcript instead of appending
                        setNewMessage(transcript.trim());
                        
                        if (textareaRef.current) {
                            textareaRef.current.focus();
                        }
                    }
                } else {
                    setIsTranscribing(false);
                }
            } catch (error) {
                console.error('Transcription error:', error);
                setIsTranscribing(false);
            } finally {
                // Clear the reference for next use
                currentTranscriptionRef.current = null;
            }
        }
    };

    // Mouse event handlers
    const handleMouseDown = (e) => {
        e.preventDefault();
        handleMicPress();
    };

    const handleMouseUp = (e) => {
        e.preventDefault();
        handleMicRelease();
    };

    const handleMouseLeave = (e) => {
        if (isPressed) {
            handleMicRelease();
        }
    };

    // Touch event handlers for mobile
    const handleTouchStart = (e) => {
        e.preventDefault();
        handleMicPress();
    };

    const handleTouchEnd = (e) => {
        e.preventDefault();
        handleMicRelease();
    };

    // Keyboard events (spacebar support)
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.code === 'Space' && !isPressed && !isLoading && speechSupported && !isListening) {
                // Only if not typing in textarea
                if (document.activeElement !== textareaRef.current) {
                    e.preventDefault();
                    handleMicPress();
                }
            }
        };

        const handleKeyUp = (e) => {
            if (e.code === 'Space' && isPressed) {
                e.preventDefault();
                handleMicRelease();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, [isPressed, isLoading, speechSupported, isListening]);

    // Cleanup if component unmounts while recording
    useEffect(() => {
        return () => {
            if (isPressed && recognitionRef.current) {
                try {
                    recognitionRef.current.stop();
                } catch (error) {
                    console.error('Error cleaning up speech recognition:', error);
                }
            }
            // Clear the transcription reference on unmount
            currentTranscriptionRef.current = null;
        };
    }, []);

    // Your existing handleDtalkResponse function remains the same
    const handleDtalkResponse = async (response) => {
        console.log("=== PROCESSING EMOTION-AWARE DTALK RESPONSE ===");
        console.log("Response:", response);
        
        if (response.messages?.[0]) {
            const msg = response.messages[0];
            const dtalkNPC = document.querySelector('#dtalk-npc');
            
            console.log("=== MESSAGE EMOTION ANALYSIS ===");
            console.log("Complete text:", msg.text);
            console.log("Animation:", msg.animation);
            console.log("Facial Expression:", msg.facialExpression);
            console.log("Is emotional:", msg.isEmotional);
            console.log("Emotion type:", msg.emotionType);
            console.log("User requested emotion:", msg.userRequestedEmotion);
            console.log("Audio present:", !!msg.audio);
            
            if (dtalkNPC) {
                console.log("Found dtalk-npc entity");
                
                const animationComponent = dtalkNPC.components['dtalk-hub-animation'];
                const facialComponent = dtalkNPC.components['dtalk-facial'];
                
                if (!animationComponent || !facialComponent) {
                    console.error("Required components not found!");
                    return;
                }

                const facialExpression = msg.facialExpression || 'default';
                const animation = msg.animation || 'TalkingOne';
                
                console.log("=== STARTING EMOTION-AWARE ANIMATION SEQUENCE ===");
                console.log("Target animation:", animation);
                console.log("Target facial expression:", facialExpression);
                console.log("Is this an emotional response:", msg.isEmotional);
                
                // STEP 1: Reset and apply initial state
                console.log("Step 1: Resetting to clean state...");
                dtalkNPC.setAttribute('dtalk-facial', {
                    facialExpression: 'default',
                    enableLipSync: false,
                    morphSpeed: 0.1,
                    visemeIntensity: 0.6
                });
                
                if (facialComponent.setExpression) {
                    facialComponent.setExpression('default');
                }
                if (facialComponent.resetLipSync) {
                    facialComponent.resetLipSync();
                }
                
                // STEP 2: Start with the target animation (emotional or talking)
                setTimeout(() => {
                    console.log("Step 2: Starting target animation:", animation);
                    
                    dtalkNPC.setAttribute('dtalk-hub-animation', {
                        animation: animation
                    });
                    
                    if (animationComponent.playAnimation) {
                        const success = animationComponent.playAnimation(animation);
                        console.log("Target animation play result:", success);
                        
                        if (!success) {
                            console.warn("Target animation failed, trying source switch...");
                            // Try emotion-specific or talking-specific source switching
                            const animationSources = {
                                'Angry': '#dtalk-angry-anim',
                                'SadIdle': '#dtalk-sad_idle-anim',
                                'HappyIdle': '#dtalk-happy_idle-anim',
                                'Surprised': '#dtalk-surprised-anim',
                                'ThoughtfulHeadShake': '#dtalk-thoughtful_headshake-anim',
                                'Defeated': '#dtalk-defeated-anim',
                                'TalkingOne': '#dtalk-talking_one-anim',
                                'TalkingTwo': '#dtalk-talking_two-anim',
                                'TalkingThree': '#dtalk-talking_three-anim'
                            };
                            
                            const targetSrc = animationSources[animation];
                            if (targetSrc && animationComponent.switchAnimationSource) {
                                console.log("Switching to animation source:", targetSrc);
                                animationComponent.switchAnimationSource(targetSrc);
                                setTimeout(() => {
                                    const retrySuccess = animationComponent.playAnimation(animation);
                                    console.log("Retry animation result:", retrySuccess);
                                    if (!retrySuccess) {
                                        console.log("Using fallback TalkingOne animation");
                                        animationComponent.playAnimation('TalkingOne');
                                    }
                                }, 500);
                            } else {
                                console.log("Using fallback TalkingOne animation");
                                animationComponent.playAnimation('TalkingOne');
                            }
                        }
                    }
                }, 100);
                
                // STEP 3: Apply facial expression
                setTimeout(() => {
                    console.log("Step 3: Applying facial expression:", facialExpression);
                    
                    dtalkNPC.setAttribute('dtalk-facial', {
                        facialExpression: facialExpression,
                        enableLipSync: true,
                        morphSpeed: 0.2,
                        visemeIntensity: 0.7
                    });
                    
                    if (facialComponent.setExpression) {
                        facialComponent.setExpression(facialExpression);
                        console.log("Facial expression applied:", facialExpression);
                    }
                }, 250);

                // STEP 4: Handle audio with emotion context
                if (msg.audio && voiceEnabled) {
                    console.log("=== PROCESSING AUDIO WITH EMOTION CONTEXT ===");
                    
                    const audio = new Audio(`data:audio/mp3;base64,${msg.audio}`);
                    
                    // Enhanced audio loading
                    audio.addEventListener('loadedmetadata', () => {
                        console.log("Audio loaded - Duration:", audio.duration);
                        console.log("Animation type:", msg.isEmotional ? 'Emotional' : 'Neutral');
                    });
                    
                    // STEP 5: Initialize lip sync
                    if (msg.lipsync && msg.lipsync.mouthCues && msg.lipsync.mouthCues.length > 0) {
                        console.log(`Processing ${msg.lipsync.mouthCues.length} mouth cues with emotion context`);
                        
                        setTimeout(() => {
                            if (facialComponent && facialComponent.handleLipsync) {
                                facialComponent.handleLipsync(msg.lipsync, audio);
                                console.log("Lip sync initialized with emotion context");
                            }
                        }, 400);
                    }

                    // Audio completion handler
                    audio.onended = () => {
                        console.log("=== EMOTION-AWARE AUDIO PLAYBACK COMPLETED ===");
                        console.log("Final facial expression:", facialExpression);
                        console.log("Was emotional:", msg.isEmotional);
                        
                        // Reset lip sync but maintain facial expression briefly
                        if (facialComponent && facialComponent.resetLipSync) {
                            facialComponent.resetLipSync();
                        }

                        // Return to idle after a brief pause
                        setTimeout(() => {
                            console.log("Returning to Idle animation");
                            dtalkNPC.setAttribute('dtalk-hub-animation', {
                                animation: 'Idle'
                            });
                            
                            if (animationComponent.playAnimation) {
                                animationComponent.playAnimation('Idle');
                            }
                            
                            // Keep emotional facial expressions longer for impact
                            const expressionKeepTime = msg.isEmotional ? 3000 : 1500;
                            setTimeout(() => {
                                console.log("Gradually returning to default expression");
                                dtalkNPC.setAttribute('dtalk-facial', {
                                    facialExpression: 'default',
                                    enableLipSync: false,
                                    morphSpeed: 0.5
                                });
                                
                                if (facialComponent.setExpression) {
                                    facialComponent.setExpression('default');
                                }
                            }, expressionKeepTime);
                        }, 1000);
                    };

                    audio.onerror = (error) => {
                        console.error("Audio playback error:", error);
                        
                        if (facialComponent && facialComponent.resetLipSync) {
                            facialComponent.resetLipSync();
                        }
                        
                        dtalkNPC.setAttribute('dtalk-hub-animation', { animation: 'Idle' });
                        setTimeout(() => {
                            dtalkNPC.setAttribute('dtalk-facial', {
                                facialExpression: 'default',
                                enableLipSync: false
                            });
                        }, 2000);
                    };

                    // Start audio playback
                    try {
                        console.log("=== STARTING EMOTION-AWARE AUDIO PLAYBACK ===");
                        await audio.play();
                        console.log("Emotion-aware audio playback started successfully");
                    } catch (error) {
                        console.error("Failed to start emotion-aware audio playback:", error);
                        audio.onerror(error);
                    }
                } else {
                    console.log("=== NO AUDIO - EMOTION-AWARE ANIMATION ONLY MODE ===");
                    
                    // Handle emotion-aware animations without audio
                    const estimatedDuration = Math.max(5000, msg.text.length * 60);
                    const emotionalDuration = msg.isEmotional ? estimatedDuration * 1.5 : estimatedDuration;
                    
                    console.log("Using emotion-aware animation-only mode");
                    console.log("Estimated duration:", emotionalDuration);
                    
                    setTimeout(() => {
                        dtalkNPC.setAttribute('dtalk-hub-animation', {
                            animation: 'Idle'
                        });
                        
                        if (animationComponent.playAnimation) {
                            animationComponent.playAnimation('Idle');
                        }
                        
                        setTimeout(() => {
                            dtalkNPC.setAttribute('dtalk-facial', {
                                facialExpression: 'default'
                            });
                            
                            if (facialComponent.setExpression) {
                                facialComponent.setExpression('default');
                            }
                        }, msg.isEmotional ? 4000 : 2000);
                    }, emotionalDuration);
                }
            } else {
                console.error("dtalk-npc entity not found!");
            }
        } else {
            console.error("No messages in response:", response);
        }
    };

    const speak = (text) => {
        if (voiceEnabled) {
            setIsSpeaking(true);
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.onend = () => setIsSpeaking(false);
            speechSynthesis.speak(utterance);
        }
    };

    const sendMessage = async (message) => {
        if (!isLoading) {
            // Add user message to chat IMMEDIATELY
            setMessages(prevMessages => [...prevMessages, { text: message, self: true }]);
            
            setIsLoading(true);
            setError(null);
            try {
                const dtalkResponse = await sendToDtalk(message);
                if (dtalkResponse.messages?.length > 0) {
                    // Add AI response to chat
                    setMessages(prevMessages => [...prevMessages, { text: dtalkResponse.messages[0].text, self: false }]);
                    
                    await handleDtalkResponse(dtalkResponse);
                } else {
                    throw new Error('No response from DTalk');
                }
            } catch (error) {
                console.error("Error getting response:", error);
                setError(error.message);
                speak("I'm sorry, but I encountered an error. Please try again later.");
            } finally {
                setIsLoading(false);
            }
        }
    };

    const debouncedSendMessage = useCallback(debounce(sendMessage, 300), []);

    const handleSendMessage = useCallback((message) => {
        if (message.trim() && !isLoading) {
            setNewMessage('');
            debouncedSendMessage(message);
        }
    }, [debouncedSendMessage, isLoading]);

    const handleKeyDown = (event) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            handleSendMessage(newMessage);
        }
    };

    const toggleVoice = () => {
        setVoiceEnabled(!voiceEnabled);
        if (isSpeaking) {
            speechSynthesis.cancel();
            setIsSpeaking(false);
        }
    };

    return (
        <div className="card chat-window">
            <div className="card-header">
                DT Chat
                <div className="header-buttons">
                    <button className="close-btn" onClick={onClose} aria-label="Close">&times;</button>
                </div>
            </div>
            <div className="card-body">
                <div className="messages">
                    {messages.map((message, index) => (
                        <div key={index} className={`message ${message.self ? 'self' : 'other'}`}>
                            {message.text}
                        </div>
                    ))}
                    {isLoading && (
                        <div className="message other">
                            Thinking...
                        </div>
                    )}
                    {error && (
                        <div className="message error">
                            Error: {error}
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>
            </div>
            <div className="card-footer">
                <div className="input-group">
                    <label htmlFor="chat-input" className="sr-only">Type a message</label>
                    <textarea
                        ref={textareaRef}
                        id="chat-input"
                        name="chat-input"
                        className="form-control message-input"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={
                            isTranscribing || isListening 
                                ? "Listening... (Release to stop)" 
                                : !speechSupported 
                                    ? "Speech recognition not supported - Type a message..."
                                    : "Type a message or hold mic to record..."
                        }
                        disabled={isLoading}
                    />
                    <div className="input-icons">
                        <button
                            className={`btn btn-secondary icon-button`}
                            onClick={toggleVoice}
                            aria-label={voiceEnabled ? "Disable voice" : "Enable voice"}
                        >
                            {voiceEnabled ? <FaVolumeUp /> : <FaVolumeMute />}
                        </button>
                        
                        {/* FIXED: Microphone button with improved state handling */}
                        <button
                            className={`btn icon-button ${
                                isPressed || isTranscribing || isListening 
                                    ? "btn-danger" 
                                    : "btn-info"
                            } ${
                                isPressed || isTranscribing || isListening 
                                    ? "recording" 
                                    : ""
                            }`}
                            onMouseDown={handleMouseDown}
                            onMouseUp={handleMouseUp}
                            onMouseLeave={handleMouseLeave}
                            onTouchStart={handleTouchStart}
                            onTouchEnd={handleTouchEnd}
                            disabled={isLoading || !speechSupported}
                            aria-label={
                                isListening 
                                    ? "Recording... Release to stop" 
                                    : "Hold to record"
                            }
                            title={
                                !speechSupported
                                    ? "Speech recognition not supported"
                                    : isListening 
                                        ? "Recording... Release to stop" 
                                        : "Hold to start recording (or use Spacebar)"
                            }
                            style={{ 
                                userSelect: 'none',
                                WebkitUserSelect: 'none',
                                MozUserSelect: 'none',
                                msUserSelect: 'none'
                            }}
                        >
                            <FaMicrophone />
                        </button>

                        {/* Send button - only show when there's text and not listening */}
                        {newMessage.trim() && !isListening && (
                            <button 
                                id="send-button"
                                className="btn btn-success icon-button" 
                                onClick={() => handleSendMessage(newMessage)} 
                                disabled={isLoading}
                                aria-label="Send message"
                            >
                                <FaPaperPlane />
                            </button>
                        )}
                    </div>
                </div>
                
                {/* Status indicator */}
                {!speechSupported && (
                    <small className="text-danger mt-1">
                        Speech recognition not supported. Please use Chrome, Edge, or Safari.
                    </small>
                )}
            </div>
        </div>
    );
};

export default ChatComponent;
