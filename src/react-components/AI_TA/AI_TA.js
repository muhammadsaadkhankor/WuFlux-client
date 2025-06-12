
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { debounce } from 'lodash';
import 'bootstrap/dist/css/bootstrap.min.css';
import "./style/style.css"
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import { FaMicrophone, FaPaperPlane, FaVolumeUp, FaVolumeMute, FaCog } from 'react-icons/fa';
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
    const [showSettings, setShowSettings] = useState(false);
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

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
        }
    }, [newMessage]);

    useEffect(() => {
        saveMessagesToStorage(messages);
    }, [messages]);

    // FIXED: Enhanced DTalk response handler with proper timing
   const handleDtalkResponse = async (response) => {
    console.log("=== PROCESSING DTALK RESPONSE ===");
    console.log("Response:", response);
    
    if (response.messages?.[0]) {
        const msg = response.messages[0];
        const dtalkNPC = document.querySelector('#dtalk-npc');
        
        if (dtalkNPC) {
            console.log("Found dtalk-npc entity");
            
            if (!dtalkNPC.components['dtalk-hub-animation'] || !dtalkNPC.components['dtalk-facial']) {
                console.error("Required components not found!");
                return;
            }

            // ENHANCED: Set facial expression with more explicit handling
            const facialExpression = msg.facialExpression || 'default';
            const animation = msg.animation || 'TalkingOne';
            
            console.log("=== SETTING FACIAL EXPRESSION ===");
            console.log("Expression:", facialExpression);
            console.log("Animation:", animation);
            
            // STEP 1: Reset to default first for clean transition
            dtalkNPC.setAttribute('dtalk-facial', {
                facialExpression: 'default',
                enableLipSync: false,
                morphSpeed: 0.2,
                visemeIntensity: 0.6
            });
            
            // STEP 2: Set animation
            dtalkNPC.setAttribute('dtalk-hub-animation', {
                animation: animation
            });
            
            // STEP 3: Apply facial expression after a brief delay
            setTimeout(() => {
                console.log("Applying facial expression:", facialExpression);
                dtalkNPC.setAttribute('dtalk-facial', {
                    facialExpression: facialExpression,
                    enableLipSync: true,
                    morphSpeed: 0.15,
                    visemeIntensity: 0.6
                });
                
                // Force update the facial component
                const facialComponent = dtalkNPC.components['dtalk-facial'];
                if (facialComponent && facialComponent.setExpression) {
                    facialComponent.setExpression(facialExpression);
                }
            }, 200);

            if (msg.audio && voiceEnabled) {
                console.log("Processing audio with lipsync");
                console.log("Lipsync data:", msg.lipsync);
                
                const audio = new Audio(`data:audio/mp3;base64,${msg.audio}`);
                const facialComponent = dtalkNPC.components['dtalk-facial'];
                
                // STEP 4: Initialize lip sync after facial expression is set
                if (msg.lipsync && msg.lipsync.mouthCues && msg.lipsync.mouthCues.length > 0) {
                    console.log(`Processing ${msg.lipsync.mouthCues.length} mouth cues`);
                    
                    setTimeout(() => {
                        if (facialComponent && facialComponent.handleLipsync) {
                            facialComponent.handleLipsync(msg.lipsync, audio);
                        } else {
                            console.error("Facial component or handleLipsync method not found");
                        }
                    }, 300); // Delay to ensure facial expression is applied first
                } else {
                    console.warn("No valid lipsync data found");
                    if (facialComponent) {
                        facialComponent.setMorphTarget('mouthOpen', 0.2);
                    }
                }

                // Handle animation variations for longer messages
                let animationInterval;
                const wordCount = msg.text.split(' ').length;
                
                if (wordCount > 20) {
                    const talkingAnimations = ['TalkingOne', 'TalkingTwo', 'TalkingThree'];
                    let currentAnimIndex = talkingAnimations.indexOf(animation);
                    if (currentAnimIndex === -1) currentAnimIndex = 0;
                    
                    animationInterval = setInterval(() => {
                        currentAnimIndex = (currentAnimIndex + 1) % talkingAnimations.length;
                        const newAnimation = talkingAnimations[currentAnimIndex];
                        
                        console.log("Switching to animation:", newAnimation);
                        dtalkNPC.setAttribute('dtalk-hub-animation', {
                            animation: newAnimation
                        });
                    }, 4000);
                }

                // Audio event handlers with proper cleanup
                audio.onended = () => {
                    console.log("Audio playback ended");
                    
                    if (animationInterval) {
                        clearInterval(animationInterval);
                    }
                    
                    // Reset lip sync smoothly but MAINTAIN facial expression
                    if (facialComponent && facialComponent.resetLipSync) {
                        facialComponent.resetLipSync();
                    }

                    // Return to idle state while keeping facial expression
                    setTimeout(() => {
                        console.log("Returning to Idle state, maintaining expression:", facialExpression);
                        dtalkNPC.setAttribute('dtalk-hub-animation', {
                            animation: 'Idle'
                        });
                        // Keep the facial expression for a bit longer
                        setTimeout(() => {
                            dtalkNPC.setAttribute('dtalk-facial', {
                                facialExpression: 'default',
                                enableLipSync: false
                            });
                        }, 2000); // Keep expression for 2 more seconds
                    }, 500);
                };

                audio.onerror = (error) => {
                    console.error("Audio playback error:", error);
                    
                    if (animationInterval) {
                        clearInterval(animationInterval);
                    }
                    
                    if (facialComponent && facialComponent.resetLipSync) {
                        facialComponent.resetLipSync();
                    }
                    
                    dtalkNPC.setAttribute('dtalk-hub-animation', { animation: 'Idle' });
                    dtalkNPC.setAttribute('dtalk-facial', {
                        facialExpression: 'default',
                        enableLipSync: false
                    });
                };

                // Start audio playback
                try {
                    await audio.play();
                    console.log("Audio playback started successfully");
                } catch (error) {
                    console.error("Failed to start audio playback:", error);
                    audio.onerror(error);
                }
            } else {
                console.log("No audio or voice disabled - using animation only");
                
                // Play animation without audio for appropriate duration
                const estimatedDuration = msg.text.length * 50;
                setTimeout(() => {
                    dtalkNPC.setAttribute('dtalk-hub-animation', {
                        animation: 'Idle'
                    });
                    // Keep facial expression longer for visual effect
                    setTimeout(() => {
                        dtalkNPC.setAttribute('dtalk-facial', {
                            facialExpression: 'default'
                        });
                    }, 3000);
                }, Math.max(3000, estimatedDuration));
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

    const handleSendMessage = useCallback((message) => {
        if (message.trim() && !isLoading) {
            setNewMessage('');
            resetTranscript();
            debouncedSendMessage(message);
        }
    }, [debouncedSendMessage, isLoading, resetTranscript]);

    const handleKeyDown = (event) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            handleSendMessage(newMessage);
        }
    };

    const handleMicrophoneToggle = async () => {
        if (isListening) {
            SpeechRecognition.stopListening();
            setIsListening(false);
            
            if (transcript) {
                try {
                    setIsLoading(true);
                    const response = await sendAudioToDtalk(transcript);
                    if (response.messages?.length > 0) {
                        // Add user message to chat
                        setMessages(prevMessages => [...prevMessages, { text: transcript, self: true }]);
                        // Add AI response to chat
                        setMessages(prevMessages => [...prevMessages, { text: response.messages[0].text, self: false }]);
                        
                        await handleDtalkResponse(response);
                    }
                } catch (error) {
                    console.error("Error:", error);
                    setError(error.message);
                } finally {
                    setIsLoading(false);
                }
            }
        } else {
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
                AI TA
                <div className="header-buttons">
                    <button 
                        className="settings-btn"
                        onClick={() => setShowSettings(true)}
                        aria-label="Settings"
                    >
                        <FaCog />
                    </button>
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
                        {newMessage.trim() ? (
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
                                className={`btn btn-info icon-button ${isListening ? 'active' : ''}`}
                                onClick={handleMicrophoneToggle}
                                disabled={isLoading}
                                aria-label={isListening ? "Stop listening" : "Start listening"}
                            >
                                <FaMicrophone />
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {showSettings && (
                <div className="settings-modal">
                    <div className="settings-content">
                        <h3>API Settings</h3>
                        <form onSubmit={async (e) => {
                            e.preventDefault();
                            try {
                                const formData = new FormData(e.target);
                                await fetch('http://localhost:3000/settings', {
                                    method: 'POST',
                                    headers: {
                                        'Content-Type': 'application/json'
                                    },
                                    body: JSON.stringify({
                                        elevenLabsApiKey: formData.get('elevenLabsKey'),
                                        elevenLabsVoiceId: formData.get('voiceId'),
                                        elevenLabsModelId: formData.get('modelId')
                                    })
                                });
                                setShowSettings(false);
                            } catch (error) {
                                setError('Failed to update settings');
                            }
                        }}>
                            <div className="form-group">
                                <label>ElevenLabs API Key</label>
                                <input
                                    type="password"
                                    name="elevenLabsKey"
                                    className="form-control"
                                />
                            </div>
                            <div className="form-group">
                                <label>Voice ID</label>
                                <input
                                    type="text"
                                    name="voiceId"
                                    className="form-control"
                                />
                            </div>
                            <div className="form-group">
                                <label>Model ID</label>
                                <input
                                    type="text"
                                    name="modelId"
                                    className="form-control"
                                    placeholder="eleven_multilingual_v1"
                                />
                            </div>
                            <button type="submit" className="btn btn-primary">
                                Save Settings
                            </button>
                        </form>
                        <button 
                            className="close-btn" 
                            onClick={() => setShowSettings(false)}
                        >
                            &times;
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ChatComponent;