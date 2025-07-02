import React, { useState } from "react";
import PropTypes from "prop-types";
import { ToolbarButton } from "./input/ToolbarButton";
import { ReactComponent as PersonIcon } from "./icons/Person.svg";
import { FormattedMessage } from "react-intl";
import { Modal } from "./modal/Modal";
import { CloseButton } from "./input/CloseButton";
import { Button } from "./input/Button";
import { Column } from "./layout/Column";
import "./styles/ChangeDTAvatar.css";

export function DTalkAvatarButton({ onAvatarChange, ...props }) {
  const [showModal, setShowModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      if (file.name.toLowerCase().endsWith('.glb') || file.type === 'model/gltf-binary') {
        setSelectedFile(file);
        const url = URL.createObjectURL(file);
        setPreviewUrl(url);
        console.log("Selected avatar file:", file.name);
      } else {
        alert("Please select a GLB file for the avatar.");
        event.target.value = '';
      }
    }
  };

  const handleConfirm = async () => {
    if (!selectedFile) {
      alert("Please select an avatar file first.");
      return;
    }

    setUploading(true);
    
    try {
      const avatarUrl = URL.createObjectURL(selectedFile);
      
      // FIXED: PROPER DTALK NPC AVATAR REPLACEMENT WITH CORRECT INITIALIZATION
      const success = await changeDTalkAvatar({
        id: 'uploaded',
        name: selectedFile.name,
        url: avatarUrl,
        file: selectedFile
      });

      if (success && onAvatarChange) {
        onAvatarChange({
          id: 'uploaded',
          name: selectedFile.name,
          url: avatarUrl
        });
      }

      setShowModal(false);
      setSelectedFile(null);
      setPreviewUrl(null);
      
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      
    } catch (error) {
      console.error("Error uploading avatar:", error);
      alert("Failed to change avatar. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const changeDTalkAvatar = async (avatar) => {
    console.log("=== FIXED DTALK AVATAR REPLACEMENT WITH PROPER INITIALIZATION ===");
    console.log("New avatar:", avatar.name);
    
    return new Promise((resolve) => {
      const dtalkNPC = document.querySelector('#dtalk-npc');
      if (!dtalkNPC) {
        console.error("DTalk NPC not found");
        resolve(false);
        return;
      }

      console.log("Found DTalk NPC, starting fixed replacement sequence...");

      // STEP 1: COMPLETE COMPONENT SHUTDOWN AND CLEANUP
      console.log("Step 1: Complete component shutdown and cleanup...");
      
      // Get references to current components
      const oldFacialComp = dtalkNPC.components['dtalk-facial'];
      const oldAnimComp = dtalkNPC.components['dtalk-hub-animation'];
      
      // Properly stop and cleanup existing systems
      if (oldAnimComp) {
        if (oldAnimComp.mixer) {
          oldAnimComp.mixer.stopAllAction();
          console.log("Stopped existing animation mixer");
        }
        // Force cleanup of the animation component
        if (oldAnimComp.remove) {
          oldAnimComp.remove();
        }
      }
      
      if (oldFacialComp && oldFacialComp.remove) {
        oldFacialComp.remove();
      }
      
      // Remove components completely
      dtalkNPC.removeAttribute('dtalk-facial');
      dtalkNPC.removeAttribute('dtalk-hub-animation');
      
      console.log("Step 1 Complete: All components removed and cleaned up");

      // STEP 2: UPDATE MODEL SOURCE AND WAIT FOR LOADING
      console.log("Step 2: Updating model source...");
      
      // Update the model source
      dtalkNPC.setAttribute('gltf-model-plus', {
        src: avatar.url,
        inflate: true
      });
      
      console.log("Model source updated to:", avatar.url);

      // STEP 3: WAIT FOR MODEL TO FULLY LOAD BEFORE REINITIALIZING
      const onNewModelLoaded = (event) => {
        console.log("Step 3: New model loaded, starting component reinitialization...");
        console.log("Model detail:", event.detail);
        
        // CRITICAL: Wait for the model to be properly attached to the DOM
        setTimeout(() => {
          console.log("Step 4: Reinitializing DTalk components...");
          
          // Apply dtalk-facial component first
          dtalkNPC.setAttribute('dtalk-facial', {
            enableBlink: true,
            blinkInterval: 5000,
            blinkDuration: 200,
            enableLipSync: true,
            debug: true,
            morphSpeed: 0.3,
            visemeIntensity: 0.8
          });
          console.log("Applied dtalk-facial component");

          // CRITICAL: Wait longer for facial component to fully initialize
          setTimeout(() => {
            // Apply dtalk-hub-animation component with FORCED SETUP
            dtalkNPC.setAttribute('dtalk-hub-animation', {
              avatarSrc: avatar.url, // CRITICAL: Use new avatar URL
              animationSrc: '#dtalk-idle-anim, #dtalk-sad_idle-anim, #dtalk-happy_idle-anim',
              defaultAnimation: 'Idle',
              animation: 'Idle',
              debug: true,
              retargetAnimations: true,
              fixAPose: true
            });
            console.log("Applied dtalk-hub-animation component");

            // STEP 5: FORCE COMPONENT INITIALIZATION WITH PROPER TIMING
            setTimeout(() => {
              console.log("Step 5: Forcing complete component initialization...");
              
              const newFacialComp = dtalkNPC.components['dtalk-facial'];
              const newAnimComp = dtalkNPC.components['dtalk-hub-animation'];
              
              if (!newFacialComp || !newAnimComp) {
                console.error("Components not found after reinitialization");
                resolve(false);
                return;
              }

              // CRITICAL: Force the animation component to reinitialize completely
              console.log("Forcing animation component to reinitialize...");
              
              // Reset the component state
              newAnimComp.mixer = null;
              newAnimComp.currentAction = null;
              newAnimComp.initComplete = false;
              newAnimComp.modelLoaded = false;
              newAnimComp.bones = {};
              newAnimComp.skeletonRoot = null;
              
              // Force the component to re-detect the new model
              newAnimComp.avatar = null;
              
              // Manually trigger model loaded event for the animation component
              const modelLoadedEvent = new CustomEvent('model-loaded', {
                detail: { 
                  model: event.detail.model || dtalkNPC.object3D,
                  src: avatar.url
                }
              });
              
              // Add a small delay then trigger the event
              setTimeout(() => {
                console.log("Manually triggering model-loaded event for animation component...");
                dtalkNPC.dispatchEvent(modelLoadedEvent);
                
                // STEP 6: WAIT FOR ANIMATION SYSTEM TO INITIALIZE AND FORCE SETUP
                const waitForAnimationInit = () => {
                  console.log("Checking animation component state...");
                  console.log("Init complete:", newAnimComp.initComplete);
                  console.log("Mixer exists:", !!newAnimComp.mixer);
                  console.log("Animations loaded:", newAnimComp.animationsLoaded);
                  console.log("Model loaded:", newAnimComp.modelLoaded);
                  
                  if (newAnimComp.initComplete && newAnimComp.mixer && newAnimComp.animations) {
                    console.log("Animation component fully initialized!");
                    
                    // Start facial behaviors
                    if (newFacialComp.startBlinking) {
                      newFacialComp.startBlinking();
                      console.log("Facial blinking started");
                    }
                    
                    // Force play Idle animation
                    setTimeout(() => {
                      if (newAnimComp.playAnimation) {
                        console.log("Starting Idle animation...");
                        const success = newAnimComp.playAnimation('Idle');
                        
                        if (success) {
                          console.log("✓ Idle animation started successfully");
                          newAnimComp.currentAnimation = 'Idle';
                        } else {
                          console.error("✗ Failed to start Idle animation");
                        }
                        
                        // Final verification
                        setTimeout(() => {
                          console.log("=== FINAL VERIFICATION ===");
                          console.log("Facial component active:", !!newFacialComp.data);
                          console.log("Animation component active:", !!newAnimComp.data);
                          console.log("Mixer ready:", !!newAnimComp.mixer);
                          console.log("Animations loaded:", newAnimComp.animations?.length || 0);
                          console.log("Current animation:", newAnimComp.currentAnimation);
                          console.log("Current action:", !!newAnimComp.currentAction);
                          
                          if (newAnimComp.mixer && newAnimComp.currentAction) {
                            console.log("✓ DTalk avatar replacement successful - all systems operational");
                          } else {
                            console.warn("⚠ DTalk avatar replacement completed but some issues detected");
                          }
                          
                          console.log("=== DTALK AVATAR REPLACEMENT COMPLETE ===");
                          resolve(true);
                        }, 1000);
                      } else {
                        console.error("playAnimation method not available");
                        resolve(false);
                      }
                    }, 500);
                    
                  } else if (newAnimComp.animations && newAnimComp.animations.length > 0) {
                    // We have animations but component isn't fully initialized
                    // Force setup manually
                    console.log("Forcing manual animation setup...");
                    
                    if (newAnimComp.setupAnimation) {
                      newAnimComp.setupAnimation(true);
                    }
                    
                    // Check again after forced setup
                    setTimeout(waitForAnimationInit, 1000);
                    
                  } else {
                    console.log("Animation component not ready yet, waiting...");
                    console.log("Animations:", newAnimComp.animations?.length || 0);
                    console.log("Init complete:", newAnimComp.initComplete);
                    console.log("Mixer:", !!newAnimComp.mixer);
                    
                    // Check again
                    setTimeout(waitForAnimationInit, 1000);
                  }
                };
                
                // Start checking for animation initialization
                setTimeout(waitForAnimationInit, 1000);
                
              }, 200);
              
            }, 1000); // Wait for animation component to attach
          }, 800); // Wait for facial component to initialize
        }, 500); // Wait for model to settle in DOM
      };

      const onModelError = (error) => {
        console.error("Model loading failed:", error);
        alert("Failed to load the avatar model. Please try a different GLB file.");
        resolve(false);
      };

      // Listen for the new model to load
      dtalkNPC.addEventListener('model-loaded', onNewModelLoaded, { once: true });
      dtalkNPC.addEventListener('model-error', onModelError, { once: true });
      
      // Timeout fallback
      setTimeout(() => {
        console.log("Model loading timeout, completing anyway...");
        onNewModelLoaded({ detail: { model: dtalkNPC.object3D } });
      }, 20000);
    });
  };

  const handleCancel = () => {
    setShowModal(false);
    setSelectedFile(null);
    setPreviewUrl(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
  };

  return (
    <>
      <ToolbarButton 
        icon={<PersonIcon />}
        preset="basic"
        onClick={() => setShowModal(true)}
        label={<FormattedMessage id="dtalk-avatar-button.label" defaultMessage="DT Avatar" />}
        {...props}
      />

      {showModal && (
        <Modal 
          title={<FormattedMessage id="dtalk-avatar-modal.title" defaultMessage="Upload DTalk Avatar" />}
          beforeTitle={<CloseButton onClick={handleCancel} />}
          className="dtalk-avatar-modal"
          overlayClassName="dtalk-avatar-modal-backdrop"
        >
          <Column padding className="dtalk-avatar-content">
            <p className="dtalk-avatar-description">
              <FormattedMessage 
                id="dtalk-avatar-modal.description" 
                defaultMessage="Upload a GLB file to replace the DTalk AI assistant avatar:" 
              />
            </p>
            
            <div className="dtalk-avatar-upload">
              <div className="file-upload-area">
                <input
                  type="file"
                  id="dtalk-avatar-file"
                  accept=".glb,model/gltf-binary"
                  onChange={handleFileSelect}
                  className="file-input"
                />
                <label htmlFor="dtalk-avatar-file" className="file-upload-label">
                  <div className="upload-icon">📁</div>
                  <span>
                    {selectedFile ? selectedFile.name : "Click to select GLB file"}
                  </span>
                </label>
              </div>
              
              {selectedFile && (
                <div className="selected-file-info">
                  <p><strong>Selected file:</strong> {selectedFile.name}</p>
                  <p><strong>Size:</strong> {(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                  <p><strong>Result:</strong> Will fully replace current DTalk avatar with all behaviors</p>
                </div>
              )}
            </div>
            
            <div className="dtalk-avatar-actions">
              <Button preset="cancel" onClick={handleCancel} disabled={uploading}>
                <FormattedMessage id="button.cancel" defaultMessage="Cancel" />
              </Button>
              <Button 
                preset="accept" 
                onClick={handleConfirm} 
                disabled={!selectedFile || uploading}
              >
                {uploading ? (
                  <FormattedMessage id="button.replacing" defaultMessage="Replacing Avatar..." />
                ) : (
                  <FormattedMessage id="button.replace-avatar" defaultMessage="Replace Avatar" />
                )}
              </Button>
            </div>
          </Column>
        </Modal>
      )}
    </>
  );
}

DTalkAvatarButton.propTypes = {
  onAvatarChange: PropTypes.func
};