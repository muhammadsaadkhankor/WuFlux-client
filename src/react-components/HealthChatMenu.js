import 'regenerator-runtime/runtime';
import React, { useState, useEffect, useRef } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import './HealthchatmenuStyle.css';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import { FaMicrophone, FaPaperPlane } from 'react-icons/fa';

import { getMessagesFromStorage, saveMessagesToStorage } from './HealthChatStorage';

const ChatComponent = ({ onClose }) => {
    const [messages, setMessages] = useState(() => getMessagesFromStorage());
    const [newMessage, setNewMessage] = useState('');
    const [isListening, setIsListening] = useState(false);
    const textareaRef = useRef(null);

    const { transcript, resetTranscript, browserSupportsSpeechRecognition } = useSpeechRecognition();

    useEffect(() => {
        if (isListening) {
            setNewMessage(transcript);
        }
    }, [transcript, isListening]);

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
        }
    }, [newMessage]);

    useEffect(() => {
        saveMessagesToStorage(messages);
    }, [messages]);

    if (!browserSupportsSpeechRecognition) {
        return <span>Browser doesn't support speech recognition.</span>;
    }

    const handleSendMessage = async (message) => {
        if (message.trim()) {
            const newMessages = [...messages, { text: message, self: true }];
            setMessages(newMessages);
            setNewMessage('');
            resetTranscript();

            // Send message to the backend
            try {
                const response = await fetch('http://localhost:3000/chat', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ message })
                });

                const data = await response.json();
                const botMessage = data.message;

                // Display bot message
                setMessages([...newMessages, { text: botMessage, self: false }]);

                // Convert bot message to speech
                const utterance = new SpeechSynthesisUtterance(botMessage);
                window.speechSynthesis.speak(utterance);

            } catch (error) {
                console.error('Error fetching chat response:', error);
            }
        }
    };

    const handleKeyPress = (event) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            handleSendMessage(newMessage);
        }
    };

    const handleMicrophoneToggle = () => {
        if (isListening) {
            SpeechRecognition.stopListening();
            setIsListening(false);
            handleSendMessage(transcript);
            setNewMessage('');
            resetTranscript();
        } else {
            setNewMessage('');
            resetTranscript();
            SpeechRecognition.startListening({ continuous: true });
            setIsListening(true);
        }
    };

    const handleClose = () => {
        // Stop any ongoing speech synthesis
        window.speechSynthesis.cancel();
        onClose();
    };

    return (
        <div className="card chat-window">
            <div className="card-header">
                Chat
                <button className="close-btn" onClick={handleClose}>&times;</button>
            </div>
            <div className="card-body">
                <div className="messages">
                    {messages.map((message, index) => (
                        <div key={index} className={`message ${message.self ? 'self' : 'other'}`}>
                            {message.text}
                        </div>
                    ))}
                </div>
            </div>
            <div className="card-footer">
                <div className="input-group">
                    <textarea
                        ref={textareaRef}
                        className="form-control message-input"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Type a message..."
                    />
                    <div className="input-icons">
                        {newMessage.trim() ? (
                            <button className="btn btn-success icon-button" onClick={() => handleSendMessage(newMessage)}>
                                <FaPaperPlane />
                            </button>
                        ) : (
                            <button
                                className={`btn btn-info icon-button ${isListening ? 'active' : ''}`}
                                onClick={handleMicrophoneToggle}
                            >
                                <FaMicrophone />
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ChatComponent;
