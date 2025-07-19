import React, { useState, useEffect, useRef, useCallback } from 'react';
import { debounce } from 'lodash';
import 'bootstrap/dist/css/bootstrap.min.css';
import "./style/style.css"
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import { FaMicrophone, FaPaperPlane, FaVolumeUp, FaVolumeMute } from 'react-icons/fa';
import { getMessagesFromStorage, saveMessagesToStorage } from './chatstorage';
import { sendToDtalk, sendAudioToDtalk } from "./dtalk-api"

const ChatComponent = ({ onClose }) => {
    const [messages, setMessages] = useState(() => getMessagesFromStorage());
    const [newMessage, setNewMessage] = useState('');
    const [isListening, setIsListening] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [voiceEnabled, setVoiceEnabled] = useState(true);
    const [error, setError] = useState(null);
    const [avatarState, setAvatarState] = useState({
        animation: 'Idle',
        facialExpression: 'default'
    });
    // Removed showSettings state
    const textareaRef = useRef(null);
    const messagesEndRef = useRef(null);
    const speechSynthesis = window.speechSynthesis;

    const { transcript, resetTranscript, browserSupportsSpeechRecognition } = useSpeechRecognition();

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    useEffect(() => {
        if (isListening) {
            setNewMessage(transcript);
        }
    }, [transcript, isListening]);

    // Fix 1: Stop listening when newMessage changes
    useEffect(() => {
        if (isListening && newMessage.trim() && !transcript) {
            // If we're listening but newMessage has content and transcript is empty,
            // it means the user typed something while listening
            SpeechRecognition.stopListening();
            setIsListening(false);
        }
    }, [newMessage, isListening, transcript]);

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
        }
    }, [newMessage]);

    useEffect(() => {
        saveMessagesToStorage(messages);
    }, [messages]);

    
    // Replace the handleDtalkResponse function with this emotion-aware version:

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
            setIsLoading(true);
            setError(null);
            try {
                const dtalkResponse = await sendToDtalk(message);
                if (dtalkResponse.messages?.length > 0) {
                    // Add user message to chat
                    setMessages(prevMessages => [...prevMessages, { text: message, self: true }]);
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

    // Fix 3: Update the send button handler to also stop listening if active
    const handleSendMessage = useCallback((message) => {
        if (message.trim() && !isLoading) {
            // Stop listening if it's active
            if (isListening) {
                SpeechRecognition.stopListening();
                setIsListening(false);
            }
            
            setNewMessage('');
            resetTranscript();
            debouncedSendMessage(message);
        }
    }, [debouncedSendMessage, isLoading, resetTranscript, isListening]);

    const handleKeyDown = (event) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            handleSendMessage(newMessage);
        }
    };

    // Fix 2: Modify the handleMicrophoneToggle to handle the state properly
    const handleMicrophoneToggle = async () => {
        if (isListening) {
            // Stop listening
            SpeechRecognition.stopListening();
            setIsListening(false);
            
            // Don't send automatically - just keep the transcript in newMessage
            // User can now see it and decide to send or re-record
        } else {
            // Start listening
            setNewMessage('');
            resetTranscript();
            SpeechRecognition.startListening({ continuous: true });
            setIsListening(true);
        }
    };

    const toggleVoice = () => {
        setVoiceEnabled(!voiceEnabled);
        if (isSpeaking) {
            speechSynthesis.cancel();
            setIsSpeaking(false);
        }
    };

    if (!browserSupportsSpeechRecognition) {
        return <span>Browser doesn't support speech recognition.</span>;
    }

    return (
        <div className="card chat-window">
            <div className="card-header">
                DT Chat
                <div className="header-buttons">
                    {/* Settings button removed */}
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
                        placeholder="Type a message..."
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
                        {/* Fix 4: Update the UI to show mic button state more clearly */}
                        {(newMessage.trim() && !isListening) ? (
                            <button 
                                id="send-button"
                                className="btn btn-success icon-button" 
                                onClick={() => handleSendMessage(newMessage)} 
                                disabled={isLoading}
                                aria-label="Send message"
                            >
                                <FaPaperPlane />
                            </button>
                        ) : (
                            <button
                                id="microphone-button"
                                className={`btn btn-info icon-button ${isListening ? 'active recording' : ''}`}
                                onClick={handleMicrophoneToggle}
                                disabled={isLoading}
                                aria-label={isListening ? "Stop recording" : "Start recording"}
                                title={isListening ? "Recording... Click to stop" : "Click to start recording"}
                            >
                                <FaMicrophone />
                            </button>
                        )}
                    </div>
                </div>
            </div>
            {/* Settings modal completely removed */}
        </div>
    );
};

export default ChatComponent;