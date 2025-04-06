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

   // In paste-2.txt (ChatComponent.jsx or AI_TA.js)
   const handleDtalkResponse = async (response) => {
    if (response.messages?.[0]) {
        const msg = response.messages[0];
        const dtalkNPC = document.querySelector('#dtalk-npc');
        
        if (dtalkNPC) {
            if (!dtalkNPC.components['dtalk-hub-animation'] || !dtalkNPC.components['dtalk-facial']) {
                console.error("Required components not found!");
                return;
            }

            if (msg.audio && voiceEnabled) {
                const audio = new Audio(`data:audio/mp3;base64,${msg.audio}`);
                const facialComponent = dtalkNPC.components['dtalk-facial'];

                // Set initial animation based on response emotion/type
                const initialAnimation = msg.animation || 'TalkingOne';
                console.log("Setting initial animation:", initialAnimation);
                
                // Handle emotional animations (Angry, Surprised, etc.)
                if (initialAnimation.includes('Angry') || 
                    initialAnimation.includes('Surprised') || 
                    initialAnimation.includes('Sad')) {
                    dtalkNPC.setAttribute('dtalk-hub-animation', {
                        animation: initialAnimation
                    });
                } else {
                    // Default talking animation sequence
                    let isFirstPart = true;
                    dtalkNPC.setAttribute('dtalk-hub-animation', {
                        animation: 'TalkingOne'
                    });

                    // Switch animation halfway through the audio
                    audio.addEventListener('timeupdate', () => {
                        if (isFirstPart && audio.currentTime >= audio.duration / 2) {
                            isFirstPart = false;
                            dtalkNPC.setAttribute('dtalk-hub-animation', {
                                animation: 'TalkingTwo'
                            });
                            console.log("Switching to TalkingTwo animation");
                        }
                    });
                }

                // Set facial expression
                if (msg.facialExpression) {
                    dtalkNPC.setAttribute('dtalk-facial', {
                        facialExpression: msg.facialExpression,
                        enableLipSync: true
                    });
                }

                // Handle lip sync
                if (facialComponent && msg.lipsync) {
                    console.log("Setting up lipsync:", msg.lipsync);
                    facialComponent.handleLipsync(msg.lipsync, audio);
                }

                audio.onended = () => {
                    console.log("Audio playback ended, returning to idle");
                    dtalkNPC.setAttribute('dtalk-hub-animation', {
                        animation: 'Idle'
                    });
                    dtalkNPC.setAttribute('dtalk-facial', {
                        facialExpression: 'default',
                        enableLipSync: false
                    });
                    if (facialComponent) {
                        facialComponent.resetLipSync();
                    }
                };

                try {
                    await audio.play();
                } catch (error) {
                    console.error("Audio playback error:", error);
                    if (facialComponent) {
                        facialComponent.resetLipSync();
                    }
                }
            }
        }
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
            setMessages(prevMessages => [...prevMessages, { text: message, self: true }]);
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