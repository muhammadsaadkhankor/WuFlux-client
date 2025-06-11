// import React, { useState, useEffect, useRef, useCallback } from 'react';
// import { debounce } from 'lodash';
// import 'bootstrap/dist/css/bootstrap.min.css';
// import "./style/style.css"
// import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
// import { FaMicrophone, FaPaperPlane, FaVolumeUp, FaVolumeMute, FaCog } from 'react-icons/fa';
// import { getMessagesFromStorage, saveMessagesToStorage } from './chatstorage';
// import { sendToDtalk, sendAudioToDtalk } from "./dtalk-api"

// const ChatComponent = ({ onClose }) => {
//     const [messages, setMessages] = useState(() => getMessagesFromStorage());
//     const [newMessage, setNewMessage] = useState('');
//     const [isListening, setIsListening] = useState(false);
//     const [isLoading, setIsLoading] = useState(false);
//     const [isSpeaking, setIsSpeaking] = useState(false);
//     const [voiceEnabled, setVoiceEnabled] = useState(true);
//     const [error, setError] = useState(null);
//     const [avatarState, setAvatarState] = useState({
//         animation: 'Idle',
//         facialExpression: 'default'
//     });
//     const [showSettings, setShowSettings] = useState(false);
//     const textareaRef = useRef(null);
//     const messagesEndRef = useRef(null);
//     const speechSynthesis = window.speechSynthesis;

//     const { transcript, resetTranscript, browserSupportsSpeechRecognition } = useSpeechRecognition();

//     const scrollToBottom = () => {
//         messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
//     };

//     useEffect(() => {
//         scrollToBottom();
//     }, [messages]);

//     useEffect(() => {
//         if (isListening) {
//             setNewMessage(transcript);
//         }
//     }, [transcript, isListening]);

//     useEffect(() => {
//         if (textareaRef.current) {
//             textareaRef.current.style.height = 'auto';
//             textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
//         }
//     }, [newMessage]);

//     useEffect(() => {
//         saveMessagesToStorage(messages);
//     }, [messages]);

//     const handleDtalkResponse = async (response) => {
//         if (response.messages?.[0]) {
//             const msg = response.messages[0];
//             const dtalkNPC = document.querySelector('#dtalk-npc');
            
//             if (dtalkNPC) {
//                 console.log("Found dtalk-npc entity");
                
//                 // Check for necessary components
//                 if (!dtalkNPC.components['dtalk-hub-animation'] || !dtalkNPC.components['dtalk-facial']) {
//                     console.error("Required components not found!");
//                     return;
//                 }
    
//                 if (msg.audio && voiceEnabled) {
//                     const audio = new Audio(`data:audio/mp3;base64,${msg.audio}`);
//                     const facialComponent = dtalkNPC.components['dtalk-facial'];
                    
//                     // Determine animation based on message content
//                     const text = msg.text.toLowerCase();
//                     let currentAnimation = 'TalkingOne';
//                     let currentExpression = 'default';
                    
//                     // Enhanced emotion detection
//                     if (text.includes('sad') || text.includes('sorry') || text.includes('fail') || 
//                         text.includes('regret') || text.includes('unfortunate')) {
//                         currentAnimation = 'SadIdle';
//                         currentExpression = 'sad';
//                         console.log("Setting sad animation and expression");
//                     } else if (text.includes('happy') || text.includes('great') || text.includes('excited') || 
//                              text.includes('success') || text.includes('perfect')) {
//                         currentAnimation = 'HappyIdle';
//                         currentExpression = 'smile';
//                         console.log("Setting happy animation and expression");
//                     }
    
//                     // Set initial animation
//                     console.log("Setting animation:", currentAnimation);
//                     dtalkNPC.setAttribute('dtalk-hub-animation', {
//                         animation: msg.animation || currentAnimation
//                     });
                    
//                     // Set facial expression
//                     console.log("Setting facial expression:", currentExpression);
//                     dtalkNPC.setAttribute('dtalk-facial', {
//                         facialExpression: msg.facialExpression || currentExpression,
//                         enableLipSync: true,
//                         morphSpeed: 0.15,
//                         visemeIntensity: 0.8
//                     });
    
//                     // Process lipsync data if available
//                     if (msg.lipsync) {
//                         console.log("Processing lipsync data");
//                         let lipsyncData;
                        
//                         if (Array.isArray(msg.lipsync)) {
//                             lipsyncData = { mouthCues: msg.lipsync };
//                         } else if (msg.lipsync.mouthCues) {
//                             lipsyncData = msg.lipsync;
//                         } else {
//                             console.warn("Unknown lipsync format:", msg.lipsync);
//                             lipsyncData = { mouthCues: [] };
//                         }
    
//                         if (facialComponent) {
//                             // Set base mouth shape
//                             facialComponent.setMorphTarget('mouthOpen', 0.2);
                            
//                             // Initialize lip sync
//                             if (facialComponent.handleLipsync) {
//                                 facialComponent.handleLipsync(lipsyncData, audio);
//                             }
                            
//                             // Update visemes during playback
//                             audio.addEventListener('timeupdate', () => {
//                                 if (facialComponent.updateVisemeForTime) {
//                                     facialComponent.updateVisemeForTime(audio.currentTime, lipsyncData.mouthCues);
//                                 }
//                             });
//                         }
//                     }
    
//                     // Handle audio end cleanup
//                     audio.onended = () => {
//                         console.log("Audio playback ended");
                        
//                         // Reset lip sync first
//                         if (facialComponent && facialComponent.resetLipSync) {
//                             facialComponent.resetLipSync();
//                         }
    
//                         // Keep emotion state briefly before returning to idle
//                         setTimeout(() => {
//                             console.log("Returning to Idle state");
//                             dtalkNPC.setAttribute('dtalk-hub-animation', {
//                                 animation: 'Idle'
//                             });
//                             dtalkNPC.setAttribute('dtalk-facial', {
//                                 facialExpression: 'default',
//                                 enableLipSync: false
//                             });
//                         }, 1000);
//                     };
    
//                     // Start audio playback
//                     try {
//                         await audio.play();
//                     } catch (error) {
//                         console.error("Audio playback error:", error);
                        
//                         // Reset on error
//                         if (facialComponent && facialComponent.resetLipSync) {
//                             facialComponent.resetLipSync();
//                         }
//                         dtalkNPC.setAttribute('dtalk-hub-animation', { animation: 'Idle' });
//                         dtalkNPC.setAttribute('dtalk-facial', {
//                             facialExpression: 'default',
//                             enableLipSync: false
//                         });
//                     }
//                 }
//             }
//         }
//     };
//     const speak = (text) => {
//         if (voiceEnabled) {
//             setIsSpeaking(true);
//             const utterance = new SpeechSynthesisUtterance(text);
//             utterance.onend = () => setIsSpeaking(false);
//             speechSynthesis.speak(utterance);
//         }
//     };

//     const sendMessage = async (message) => {
//         if (!isLoading) {
//             setIsLoading(true);
//             setError(null);
//             try {
//                 const dtalkResponse = await sendToDtalk(message);
//                 if (dtalkResponse.messages?.length > 0) {
//                     await handleDtalkResponse(dtalkResponse);
//                 } else {
//                     throw new Error('No response from DTalk');
//                 }
//             } catch (error) {
//                 console.error("Error getting response:", error);
//                 setError(error.message);
//                 speak("I'm sorry, but I encountered an error. Please try again later.");
//             } finally {
//                 setIsLoading(false);
//             }
//         }
//     };

//     const debouncedSendMessage = useCallback(debounce(sendMessage, 300), []);

//     const handleSendMessage = useCallback((message) => {
//         if (message.trim() && !isLoading) {
//             setMessages(prevMessages => [...prevMessages, { text: message, self: true }]);
//             setNewMessage('');
//             resetTranscript();
//             debouncedSendMessage(message);
//         }
//     }, [debouncedSendMessage, isLoading, resetTranscript]);

//     const handleKeyDown = (event) => {
//         if (event.key === 'Enter' && !event.shiftKey) {
//             event.preventDefault();
//             handleSendMessage(newMessage);
//         }
//     };

//     const handleMicrophoneToggle = async () => {
//         if (isListening) {
//             SpeechRecognition.stopListening();
//             setIsListening(false);
            
//             if (transcript) {
//                 try {
//                     setIsLoading(true);
//                     const response = await sendAudioToDtalk(transcript);
//                     if (response.messages?.length > 0) {
//                         await handleDtalkResponse(response);
//                     }
//                 } catch (error) {
//                     console.error("Error:", error);
//                     setError(error.message);
//                 } finally {
//                     setIsLoading(false);
//                 }
//             }
//         } else {
//             setNewMessage('');
//             resetTranscript();
//             SpeechRecognition.startListening({ continuous: true });
//             setIsListening(true);
//         }
//     };

//     const toggleVoice = () => {
//         setVoiceEnabled(!voiceEnabled);
//         if (isSpeaking) {
//             speechSynthesis.cancel();
//             setIsSpeaking(false);
//         }
//     };

//     if (!browserSupportsSpeechRecognition) {
//         return <span>Browser doesn't support speech recognition.</span>;
//     }

//     return (
//         <div className="card chat-window">
//             <div className="card-header">
//                 AI TA
//                 <div className="header-buttons">
//                     <button 
//                         className="settings-btn"
//                         onClick={() => setShowSettings(true)}
//                         aria-label="Settings"
//                     >
//                         <FaCog />
//                     </button>
//                     <button className="close-btn" onClick={onClose} aria-label="Close">&times;</button>
//                 </div>
//             </div>
//             <div className="card-body">
//                 <div className="messages">
//                     {messages.map((message, index) => (
//                         <div key={index} className={`message ${message.self ? 'self' : 'other'}`}>
//                             {message.text}
//                         </div>
//                     ))}
//                     {isLoading && (
//                         <div className="message other">
//                             Thinking...
//                         </div>
//                     )}
//                     {error && (
//                         <div className="message error">
//                             Error: {error}
//                         </div>
//                     )}
//                     <div ref={messagesEndRef} />
//                 </div>
//             </div>
//             <div className="card-footer">
//                 <div className="input-group">
//                     <label htmlFor="chat-input" className="sr-only">Type a message</label>
//                     <textarea
//                         ref={textareaRef}
//                         id="chat-input"
//                         name="chat-input"
//                         className="form-control message-input"
//                         value={newMessage}
//                         onChange={(e) => setNewMessage(e.target.value)}
//                         onKeyDown={handleKeyDown}
//                         placeholder="Type a message..."
//                         disabled={isLoading}
//                     />
//                     <div className="input-icons">
//                         <button
//                             className={`btn btn-secondary icon-button`}
//                             onClick={toggleVoice}
//                             aria-label={voiceEnabled ? "Disable voice" : "Enable voice"}
//                         >
//                             {voiceEnabled ? <FaVolumeUp /> : <FaVolumeMute />}
//                         </button>
//                         {newMessage.trim() ? (
//                             <button 
//                                 id="send-button"
//                                 className="btn btn-success icon-button" 
//                                 onClick={() => handleSendMessage(newMessage)} 
//                                 disabled={isLoading}
//                                 aria-label="Send message"
//                             >
//                                 <FaPaperPlane />
//                             </button>
//                         ) : (
//                             <button
//                                 id="microphone-button"
//                                 className={`btn btn-info icon-button ${isListening ? 'active' : ''}`}
//                                 onClick={handleMicrophoneToggle}
//                                 disabled={isLoading}
//                                 aria-label={isListening ? "Stop listening" : "Start listening"}
//                             >
//                                 <FaMicrophone />
//                             </button>
//                         )}
//                     </div>
//                 </div>
//             </div>

//             {showSettings && (
//                 <div className="settings-modal">
//                     <div className="settings-content">
//                         <h3>API Settings</h3>
//                         <form onSubmit={async (e) => {
//                             e.preventDefault();
//                             try {
//                                 const formData = new FormData(e.target);
//                                 await fetch('http://localhost:3000/settings', {
//                                     method: 'POST',
//                                     headers: {
//                                         'Content-Type': 'application/json'
//                                     },
//                                     body: JSON.stringify({
//                                         elevenLabsApiKey: formData.get('elevenLabsKey'),
//                                         elevenLabsVoiceId: formData.get('voiceId'),
//                                         elevenLabsModelId: formData.get('modelId')
//                                     })
//                                 });
//                                 setShowSettings(false);
//                             } catch (error) {
//                                 setError('Failed to update settings');
//                             }
//                         }}>
//                             <div className="form-group">
//                                 <label>ElevenLabs API Key</label>
//                                 <input
//                                     type="password"
//                                     name="elevenLabsKey"
//                                     className="form-control"
//                                 />
//                             </div>
//                             <div className="form-group">
//                                 <label>Voice ID</label>
//                                 <input
//                                     type="text"
//                                     name="voiceId"
//                                     className="form-control"
//                                 />
//                             </div>
//                             <div className="form-group">
//                                 <label>Model ID</label>
//                                 <input
//                                     type="text"
//                                     name="modelId"
//                                     className="form-control"
//                                     placeholder="eleven_multilingual_v1"
//                                 />
//                             </div>
//                             <button type="submit" className="btn btn-primary">
//                                 Save Settings
//                             </button>
//                         </form>
//                         <button 
//                             className="close-btn" 
//                             onClick={() => setShowSettings(false)}
//                         >
//                             &times;
//                         </button>
//                     </div>
//                 </div>
//             )}
//         </div>
//     );
// };

// export default ChatComponent;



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

    // Helper function to get a random talking animation
    const getRandomTalkingAnimation = () => {
        const talkingAnimations = ['TalkingOne', 'TalkingTwo', 'TalkingThree'];
        const randomIndex = Math.floor(Math.random() * talkingAnimations.length);
        return talkingAnimations[randomIndex];
    };

    // Helper function to determine emotion and animation based on message content
    const determineEmotionAndAnimation = (text) => {
        text = text.toLowerCase();
        
        // First try to detect the emotion from the text
        if (text.includes('sad') || text.includes('sorry') || text.includes('fail') || 
            text.includes('regret') || text.includes('unfortunate')) {
            return {
                animation: 'SadIdle',
                facialExpression: 'sad'
            };
        } else if (text.includes('happy') || text.includes('great') || text.includes('excited') || 
                 text.includes('success') || text.includes('perfect') || text.includes('excellent')) {
            return {
                animation: 'HappyIdle',
                facialExpression: 'smile'
            };
        } else if (text.includes('surprised') || text.includes('wow') || 
                 text.includes('amazing') || text.includes('unexpected')) {
            return {
                animation: 'Surprised',
                facialExpression: 'surprised'
            };
        } else if (text.includes('angry') || text.includes('mad') || text.includes('upset') || 
                 text.includes('frustrat')) {
            return {
                animation: 'Angry',
                facialExpression: 'angry'
            };
        } else if (text.includes('think') || text.includes('consider') || 
                 text.includes('ponder') || text.includes('reflect')) {
            return {
                animation: 'ThoughtfulHeadShake',
                facialExpression: 'default'
            };
        } else if (text.includes('no') || text.includes('disagree') || text.includes('incorrect') || 
                 text.includes('wrong') || text.includes('not right')) {
            return {
                animation: 'DismissingGesture',
                facialExpression: 'default'
            };
        } else {
            // If no specific emotion detected, use a random talking animation
            return {
                animation: getRandomTalkingAnimation(),
                facialExpression: 'default'
            };
        }
    };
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

            // Set facial expression FIRST
            console.log("Setting facial expression:", msg.facialExpression || 'default');
            dtalkNPC.setAttribute('dtalk-facial', {
                facialExpression: msg.facialExpression || 'default',
                enableLipSync: true,
                morphSpeed: 0.15,
                visemeIntensity: 0.8
            });

            // Set animation
            console.log("Setting animation:", msg.animation || 'TalkingOne');
            dtalkNPC.setAttribute('dtalk-hub-animation', {
                animation: msg.animation || 'TalkingOne'
            });

            if (msg.audio && voiceEnabled) {
                console.log("Processing audio with lipsync");
                console.log("Lipsync data:", msg.lipsync);
                
                const audio = new Audio(`data:audio/mp3;base64,${msg.audio}`);
                const facialComponent = dtalkNPC.components['dtalk-facial'];
                
                // Validate lipsync data
                if (msg.lipsync && msg.lipsync.mouthCues && msg.lipsync.mouthCues.length > 0) {
                    console.log(`Processing ${msg.lipsync.mouthCues.length} mouth cues`);
                    
                    // Initialize lip sync with proper data
                    if (facialComponent && facialComponent.handleLipsync) {
                        facialComponent.handleLipsync(msg.lipsync, audio);
                    } else {
                        console.error("Facial component or handleLipsync method not found");
                    }
                } else {
                    console.warn("No valid lipsync data found");
                    // Set basic mouth movement
                    if (facialComponent) {
                        facialComponent.setMorphTarget('mouthOpen', 0.3);
                    }
                }

                // Handle varied animations for longer messages
                let animationInterval;
                if (msg.text.split(' ').length > 30) {
                    const talkingAnimations = ['TalkingOne', 'TalkingTwo', 'TalkingThree'];
                    let currentAnimIndex = 0;
                    
                    animationInterval = setInterval(() => {
                        currentAnimIndex = (currentAnimIndex + 1) % talkingAnimations.length;
                        const newAnimation = talkingAnimations[currentAnimIndex];
                        
                        console.log("Switching to animation:", newAnimation);
                        dtalkNPC.setAttribute('dtalk-hub-animation', {
                            animation: newAnimation
                        });
                    }, 3500);
                }

                // Audio event handlers
                audio.onended = () => {
                    console.log("Audio playback ended");
                    
                    if (animationInterval) {
                        clearInterval(animationInterval);
                    }
                    
                    if (facialComponent && facialComponent.resetLipSync) {
                        facialComponent.resetLipSync();
                    }

                    setTimeout(() => {
                        console.log("Returning to Idle state");
                        dtalkNPC.setAttribute('dtalk-hub-animation', {
                            animation: 'Idle'
                        });
                        dtalkNPC.setAttribute('dtalk-facial', {
                            facialExpression: 'default',
                            enableLipSync: false
                        });
                    }, 1000);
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
                
                // Just play animation without audio
                setTimeout(() => {
                    dtalkNPC.setAttribute('dtalk-hub-animation', {
                        animation: 'Idle'
                    });
                    dtalkNPC.setAttribute('dtalk-facial', {
                        facialExpression: 'default'
                    });
                }, 3000);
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