// AFRAME.registerComponent("dtalk-skeleton-debug", {
//   init() {
//     this.el.addEventListener("model-loaded", this.analyzeSkeleton.bind(this));
//   },
  
//   analyzeSkeleton(e) {
//     const model = e.detail.model;
//     console.log("Analyzing skeleton structure...");
//     this.printHierarchy(model);
//   },
  
//   printHierarchy(node, level = 0) {
//     const prefix = '  '.repeat(level);
//     console.log(`${prefix}${node.name} [${node.type}]`);
    
//     if (node.isBone) {
//       console.log(`${prefix}└─ Bone Info:`);
//       console.log(`${prefix}   Position:`, node.position.toArray());
//       console.log(`${prefix}   Rotation:`, node.rotation.toArray());
//     }
  
//     if (node.children) {
//       node.children.forEach(child => this.printHierarchy(child, level + 1));
//     }
//   }
//   });

//   AFRAME.registerComponent("dtalk-npc-ik-controller", {
//   schema: {
//     leftEye: { type: "string", default: "LeftEye" },
//     rightEye: { type: "string", default: "RightEye" },
//     head: { type: "string", default: "Head" },
//     neck: { type: "string", default: "Neck" },
//     leftHand: { type: "string", default: "LeftHand" },
//     rightHand: { type: "string", default: "RightHand" },
//     leftArm: { type: "string", default: "LeftArm" },
//     rightArm: { type: "string", default: "RightArm" },
//     leftFoot: { type: "string", default: "LeftFoot" },
//     rightFoot: { type: "string", default: "RightFoot" },
//     chest: { type: "string", default: "Spine" },
//     rotationSpeed: { default: 8 },
//     maxLerpAngle: { default: 90 * THREE.MathUtils.DEG2RAD },
//     alwaysUpdate: { type: "boolean", default: false }
//   },

//   init() {
//     this.skeletonRoot = null;
//     this.bones = {};
//     this.ikRoot = this.findIKRoot(this.el);
//     this.avatar = this.el.object3D;
//     this.skeletonLoaded = false;
    
//     this.el.addEventListener("model-loaded", this.onModelLoaded.bind(this));
//   },

//   findIKRoot(entity) {
//     while (entity && !(entity.components && entity.components["ik-root"])) {
//       entity = entity.parentNode;
//     }
//     return entity && entity.components["ik-root"];
//   },

//   onModelLoaded(event) {
//     if (!event.detail.model) {
//       console.warn("[dtalk-npc-ik-controller] Model loaded event without model");
//       return;
//     }
    
//     this.avatar = event.detail.model;
//     this.skeletonLoaded = true;
//     this.findSkeletonAndBones();
//   },

//   findSkeletonAndBones() {
//     if (!this.avatar) return;
//     this.bones = {};
    
//     const rootNames = ["Armature", "Root", "Hips", "AvatarRoot", "Skeleton"];
    
//     this.avatar.traverse(node => {
//       if (node.isBone || node.type === "Bone") {
//         this.bones[node.name] = node;
//       }
//       if (!this.skeletonRoot && rootNames.includes(node.name)) {
//         this.skeletonRoot = node;
//       }
//     });
    
//     if (!this.skeletonRoot && Object.keys(this.bones).length > 0) {
//       for (const name of ["Hips", "Root", "Pelvis", "mixamorig:Hips", "hip", "SpineBase"]) {
//         if (this.bones[name]) {
//           this.skeletonRoot = this.bones[name];
//           break;
//         }
//       }
//     }
    
//     if (!this.skeletonRoot) {
//       this.skeletonRoot = this.avatar;
//     }
    
//     console.log("[dtalk-npc-ik-controller] Skeleton root found:", this.skeletonRoot.name);
//   },

//   tick(time, dt) {
//     if (!this.ikRoot || !this.skeletonLoaded) {
//       return;
//     }
    
//     const root = this.ikRoot.el.object3D;
//     root.updateMatrices();
    
//     const { camera } = this.ikRoot;
//     camera.object3D.updateMatrix();
    
//     this.updateIK(dt);
//   },
  
//   updateIK(dt) {
//     if (!this.skeletonRoot || !this.avatar) return;
    
//     const { rotationSpeed, maxLerpAngle } = this.data;
//     const cameraForward = new THREE.Matrix4().multiplyMatrices(this.ikRoot.camera.object3D.matrix, new THREE.Matrix4().makeRotationY(Math.PI));
    
//     const cameraYRotation = new THREE.Euler().setFromRotationMatrix(cameraForward, "YXZ");
//     cameraYRotation.x = 0;
//     cameraYRotation.z = 0;
    
//     const cameraYQuaternion = new THREE.Quaternion().setFromEuler(cameraYRotation);
    
//     this.avatar.quaternion.slerpQuaternions(
//       this.avatar.quaternion,
//       cameraYQuaternion,
//       (rotationSpeed * dt) / 1000
//     );
    
//     this.avatar.matrixNeedsUpdate = true;
//   }
// });
  
//   // Avatar DT Prof animations
//   AFRAME.registerComponent("dtalk-hub-animation", {
//     schema: {
//       avatarSrc: { type: "string", default: "#dtalk-avatar-model" },
//       animationSrc: { type: "string", default: "#dtalk-animations" },
//       defaultAnimation: { type: "string", default: "Idle" },
//       animation: { type: "string", default: "Idle" },
//       debug: { type: "boolean", default: true },
//       retargetAnimations: { type: "boolean", default: true },
//       fixAPose: { type: "boolean", default: true }
//     },
    
//     init() {
//       this.mixer = null;
//       this.currentAction = null;
//       this.animations = null;
//       this.avatar = null;
//       this.skeletonRoot = null;
//       this.bones = {};
//       this.skinnedMeshes = [];
//       this.initComplete = false;
//       this.animationsLoaded = false;
//       this.modelLoaded = false;
//       this.retargetedAnimations = {};
//       this.identityPose = null;
//       this.retargeting = this.data.retargetAnimations;
      
//       // Track which animation is currently playing
//       this.currentAnimation = this.data.defaultAnimation;
      
//       // Animation mapping for DTALK animations
//       this.animationMap = {
//         "Idle": ["Idle", "idle", "idle_1", "idle1", "static", "rest", "standing", "stand"],
//         "TalkingOne": ["TalkingOne", "talking_one", "talking1", "talk_1", "talk1", "speak", "speaking"],
//         "TalkingTwo": ["TalkingTwo", "talking_two", "talking2", "talk_2", "talk2", "chat"], 
//         "TalkingThree": ["TalkingThree", "talking_three", "talking3", "talk_3", "talk3", "conversation"],
//         "SadIdle": ["SadIdle", "sad_idle", "sad", "sad1", "unhappy"],
//         "HappyIdle": ["HappyIdle", "happy_idle", "happy", "happy1", "joyful", "cheerful"],
//         "Defeated": ["Defeated", "defeated", "lose", "lost", "failure", "disappointed"],
//         "Angry": ["Angry", "angry", "mad", "upset", "furious", "annoyed"],
//         "Surprised": ["Surprised", "surprised", "shock", "shocked", "amazed", "astonished"],
//         "DismissingGesture": ["DismissingGesture", "dismissing", "dismiss", "wave_off", "hand_gesture"],
//         "ThoughtfulHeadShake": ["ThoughtfulHeadShake", "thoughtful", "headshake", "thinking", "pondering", "consider"]
//       };
      
//       // Listen for model loaded event
//       this.el.addEventListener("model-loaded", this.onAvatarLoaded.bind(this));
      
//       // Load animations
//       this.loadAnimations();
      
//       // Setup loading check interval
//       this.loadingCheckInterval = setInterval(() => {
//         if (!this.initComplete && this.modelLoaded && this.animationsLoaded) {
//           this.setupAnimation();
//         }
//       }, 1000);
      
//       // Debug global access
//       window._dtalkAnimDebug = {
//         component: this,
//         getAnimations: () => this.animations ? this.animations.map(a => a.name) : [],
//         playAnimation: (name) => this.playAnimation(name),
//         bones: this.bones,
//         forceRetarget: () => {
//           this.retargetedAnimations = {};
//           this.retargeting = true;
//           return this.playAnimation(this.currentAnimation);
//         },
//         forceSetup: () => this.setupAnimation(true)
//       };
      
//       if (this.data.debug) {
//         console.log("[dtalk-hub-animation] Initialized", {
//           avatarSrc: this.data.avatarSrc,
//           animationSrc: this.data.animationSrc
//         });
//       }
//     },
    
//     loadAnimations() {
//       // Store original animation source for later reference
//       this.originalAnimSrc = this.data.animationSrc;
//       const animSrc = this.data.animationSrc;
      
//       if (this.data.debug) {
//         console.log(`[dtalk-hub-animation] Loading animations from source: ${animSrc}`);
//       }
      
//       // Check if the animSrc element already exists and has animations
//       const animElement = document.querySelector(animSrc);
//       if (animElement && animElement.object3D && animElement.object3D.animations) {
//         this.animations = animElement.object3D.animations;
//         this.animationsLoaded = true;
        
//         if (this.data.debug) {
//           console.log(`[dtalk-hub-animation] Loaded ${this.animations.length} animations directly:`, 
//             this.animations.map(a => a.name).join(", "));
//         }
//         return;
//       }
      
//       // Create a new entity to load animations
//       this.animationsEntity = document.createElement('a-entity');
//       this.animationsEntity.setAttribute('gltf-model-plus', {
//         src: animSrc,
//         inflate: true
//       });
//       this.animationsEntity.setAttribute('visible', false);
//       this.animationsEntity.addEventListener('model-loaded', (event) => {
//         if (event.detail && event.detail.model && event.detail.model.animations) {
//           this.animations = event.detail.model.animations;
          
//           if (this.data.debug) {
//             console.log(`[dtalk-hub-animation] Loaded ${this.animations.length} animations:`, 
//               this.animations.map(a => a.name).join(", "));
//           }
          
//           this.animationsLoaded = true;
          
//           // Try to setup animation if model is already loaded
//           if (this.modelLoaded) {
//             this.setupAnimation();
//           }
//         } else {
//           console.warn("[dtalk-hub-animation] No animations found in model");
//         }
//       });
      
//       // Add to scene temporarily
//       this.el.sceneEl.appendChild(this.animationsEntity);
//     },

//     switchAnimationSource(newSrc) {
//       if (this.data.animationSrc === newSrc) return; // Already using this source
      
//       if (this.data.debug) {
//         console.log(`[dtalk-hub-animation] Switching animation source to: ${newSrc}`);
//       }
      
//       // Clean up old animation entity if it exists
//       if (this.animationsEntity && this.animationsEntity.parentNode) {
//         this.animationsEntity.parentNode.removeChild(this.animationsEntity);
//       }
      
//       // Update the animation source
//       this.el.setAttribute('dtalk-hub-animation', 'animationSrc', newSrc);
      
//       // Reset animation loading state
//       this.animations = null;
//       this.animationsLoaded = false;
      
//       // Load the new animations
//       this.loadAnimations();
      
//       // Set up a check for when animations are loaded
//       const checkAnimsLoaded = () => {
//         if (this.animationsLoaded) {
//           // Animations loaded, try to play the desired animation
//           const animToPlay = this.currentAnimation || this.data.defaultAnimation;
          
//           if (this.data.debug) {
//             console.log(`[dtalk-hub-animation] New animations loaded, playing: ${animToPlay}`);
//           }
          
//           this.playAnimation(animToPlay);
//         } else {
//           // Check again in a bit
//           setTimeout(checkAnimsLoaded, 100);
//         }
//       };
      
//       // Start checking
//       checkAnimsLoaded();
//     },
    
//     onAnimationsLoaded(event) {
//       // Get animations either from the event or from the entity
//       if (event && event.detail && event.detail.model && event.detail.model.animations) {
//         this.animations = event.detail.model.animations;
//       } else if (this.animationsEntity && this.animationsEntity.object3D && 
//                  this.animationsEntity.object3D.animations) {
//         this.animations = this.animationsEntity.object3D.animations;
//       }
      
//       if (this.animations && this.animations.length > 0) {
//         if (this.data.debug) {
//           console.log("[dtalk-hub-animation] Animations loaded:", 
//             this.animations.map(a => a.name).join(", "));
//         }
        
//         this.animationsLoaded = true;
        
//         // Attempt setup if model is also loaded
//         if (this.modelLoaded) {
//           this.setupAnimation();
//         }
//       } else {
//         console.warn("[dtalk-hub-animation] No animations found");
//       }
//     },
    
//     onAvatarLoaded(event) {
//       if (!event.detail.model) {
//         console.warn("[dtalk-hub-animation] Model loaded event without model");
//         return;
//       }
      
//       this.avatar = event.detail.model;
//       this.modelLoaded = true;
      
//       if (this.data.debug) {
//         console.log("[dtalk-hub-animation] Avatar loaded:", this.avatar);
//       }
      
//       // Find the skeleton root and bones for animation
//       this.findSkeletonAndBones();
      
//       // Save the identity pose if requested
//       if (this.data.fixAPose) {
//         this.saveIdentityPose();
//       }
      
//       // Try to setup animation if we have both avatar and animations
//       if (this.animationsLoaded) {
//         this.setupAnimation();
//       }
//     },
    
//     findSkeletonAndBones() {
//       if (!this.avatar) return;
      
//       // Reset collections
//       this.bones = {};
//       this.skinnedMeshes = [];
      
//       // Look for common skeleton root names
//       const rootNames = ['Armature', 'Root', 'Hips', 'AvatarRoot', 'Skeleton'];
      
//       this.avatar.traverse(node => {
//         // Store any skinned mesh
//         if (node.isSkinnedMesh) {
//           this.skinnedMeshes.push(node);
          
//           // Extract bones from the skeleton
//           if (node.skeleton && node.skeleton.bones) {
//             node.skeleton.bones.forEach(bone => {
//               this.bones[bone.name] = bone;
//             });
//           }
//         }
        
//         // Store bones directly
//         if (node.isBone || node.type === 'Bone') {
//           this.bones[node.name] = node;
//         }
        
//         // Check for known root names
//         if (!this.skeletonRoot && rootNames.includes(node.name)) {
//           this.skeletonRoot = node;
//           if (this.data.debug) {
//             console.log(`[dtalk-hub-animation] Found skeleton root by name: ${node.name}`);
//           }
//         }
//       });
      
//       // If no skeleton root found yet, try to find it from bones
//       if (!this.skeletonRoot && Object.keys(this.bones).length > 0) {
//         // Look for common root bone names
//         for (const name of ['Hips', 'Root', 'Pelvis', 'mixamorig:Hips', 'hip', 'SpineBase']) {
//           if (this.bones[name]) {
//             this.skeletonRoot = this.bones[name];
//             if (this.data.debug) {
//               console.log(`[dtalk-hub-animation] Found skeleton root by bone name: ${name}`);
//             }
//             break;
//           }
//         }
        
//         // If still no root found, try to find the topmost bone
//         if (!this.skeletonRoot) {
//           for (const bone of Object.values(this.bones)) {
//             // Find a bone that has no bone parent or its parent is the avatar
//             if (!bone.parent || !this.bones[bone.parent.name]) {
//               this.skeletonRoot = bone;
//               if (this.data.debug) {
//                 console.log(`[dtalk-hub-animation] Found skeleton root as topmost bone: ${bone.name}`);
//               }
//               break;
//             }
//           }
//         }
//       }
      
//       // If no skeleton root found, use the avatar itself
//       if (!this.skeletonRoot) {
//         this.skeletonRoot = this.avatar;
//         if (this.data.debug) {
//           console.log(`[dtalk-hub-animation] Using avatar as skeleton root`);
//         }
//       }
      
//       if (this.data.debug) {
//         console.log(`[dtalk-hub-animation] Found ${Object.keys(this.bones).length} bones and ${this.skinnedMeshes.length} skinned meshes`);
//       }
//     },
    
//     saveIdentityPose() {
//       if (!this.bones || Object.keys(this.bones).length === 0) return;
      
//       this.identityPose = {};
      
//       // Save the current rotation of each bone
//       Object.entries(this.bones).forEach(([name, bone]) => {
//         if (bone.quaternion) {
//           this.identityPose[name] = {
//             quaternion: bone.quaternion.clone(),
//             position: bone.position.clone()
//           };
//         }
//       });
      
//       if (this.data.debug) {
//         console.log(`[dtalk-hub-animation] Saved identity pose for ${Object.keys(this.identityPose).length} bones`);
//       }
//     },
    
//     setupAnimation(forceSetup = false) {
//       // We need both the avatar and animations to proceed
//       if (!this.avatar || !this.animations || this.animations.length === 0) {
//         return;
//       }
      
//       // Skip if already initialized unless forced
//       if (this.initComplete && !forceSetup) {
//         return;
//       }
      
//       if (!this.skeletonRoot) {
//         this.findSkeletonAndBones();
//       }
      
//       // Create animation mixer using the skeleton root
//       try {
//         if (this.mixer) {
//           // Stop any existing actions
//           this.mixer.stopAllAction();
//         }
        
//         this.mixer = new THREE.AnimationMixer(this.skeletonRoot);
        
//         if (this.data.debug) {
//           console.log(`[dtalk-hub-animation] Created animation mixer for: ${this.skeletonRoot.name || 'unnamed'}`);
//         }
        
//         // Clear any retargeted animations cache when recreating the mixer
//         this.retargetedAnimations = {};
        
//         // Play default animation immediately
//         setTimeout(() => {
//           this.playAnimation(this.data.defaultAnimation);
//         }, 100);
        
//         this.initComplete = true;
        
//         // Clear the loading check interval
//         if (this.loadingCheckInterval) {
//           clearInterval(this.loadingCheckInterval);
//           this.loadingCheckInterval = null;
//         }
//       } catch (error) {
//         console.error("[dtalk-hub-animation] Error setting up animation:", error);
//       }
//     },
    
//     update(oldData) {
//       // React to animation changes
//       if (oldData.animation !== this.data.animation && this.data.animation) {
//         if (this.data.debug) {
//           console.log(`[dtalk-hub-animation] Animation change request: ${oldData.animation} → ${this.data.animation}`);
//         }
        
//         // Play the new animation
//         this.playAnimation(this.data.animation);
//       }
//     },
    
//     findAnimation(animName) {
//       if (!this.animations || !animName) return null;
      
//       // Get all possible variations/aliases for this animation name
//       const variations = this.animationMap[animName] || [animName];
      
//       // Try exact match first
//       let found = this.animations.find(anim => 
//         variations.some(variation => 
//           anim.name.toLowerCase() === variation.toLowerCase()
//         )
//       );
      
//       // Then try partial match
//       if (!found) {
//         found = this.animations.find(anim => 
//           variations.some(variation => 
//             anim.name.toLowerCase().includes(variation.toLowerCase())
//           )
//         );
//       }
      
//       // If still not found, try a more lenient match
//       if (!found) {
//         const normalizedName = animName.toLowerCase();
//         found = this.animations.find(anim => 
//           anim.name.toLowerCase().includes(normalizedName) ||
//           normalizedName.includes(anim.name.toLowerCase())
//         );
//       }
      
//       // If not found, check if we need to switch animation sources
//       if (!found) {
//         const animType = animName.toLowerCase();
//         let newSrc = null;
        
//         // Map animation types to their source assets
//         if (animType.includes('idle')) {
//           newSrc = '#dtalk-idle-anim';
//         } else if (animType.includes('talk') || animType.includes('speak')) {
//           newSrc = '#dtalk-talking-anim';
//         } else if (animType.includes('surprised')) {
//           newSrc = '#dtalk-surprised-anim';
//         } else if (animType.includes('sad')) {
//           newSrc = '#dtalk-sad_idle-anim';
//         } else if (animType.includes('happy')) {
//           newSrc = '#dtalk-happy_idle-anim';
//         } else if (animType.includes('angry')) {
//           newSrc = '#dtalk-angry-anim';
//         } else if (animType.includes('dismissing')) {
//           newSrc = '#dtalk-dismissing_gesture-anim';
//         } else if (animType.includes('thoughtful') || animType.includes('headshake')) {
//           newSrc = '#dtalk-thoughtful_head_shake-anim';
//         } else if (animType.includes('defeated')) {
//           newSrc = '#dtalk-defeated-anim';
//         } else if (animType === 'talkingone') {
//           newSrc = '#dtalk-talking_one-anim';
//         } else if (animType === 'talkingtwo') {
//           newSrc = '#dtalk-talking_two-anim';
//         }
        
//         // If we found a matching source and it's different, switch to it
//         if (newSrc && newSrc !== this.data.animationSrc) {
//           if (this.data.debug) {
//             console.log(`[dtalk-hub-animation] Animation "${animName}" not found in current source, switching to ${newSrc}`);
//           }
          
//           // Switch animation source and return null to signal we're in the middle of switching
//           this.switchAnimationSource(newSrc);
//           return null;
//         }
//       }
      
//       // If all else fails, use the first animation
//       if (!found && this.animations.length > 0) {
//         if (this.data.debug) {
//           console.warn(`[dtalk-hub-animation] Animation "${animName}" not found, using first available animation`);
//         }
//         found = this.animations[0];
//       }
      
//       return found;
//     },
    
//     retargetAnimation(animation) {
//       // If retargeting is disabled or we don't have enough bones, skip retargeting
//       if (!this.retargeting || !animation || !animation.tracks || 
//           Object.keys(this.bones).length === 0) {
//         return animation;
//       }
      
//       // Check if we already retargeted this animation
//       if (this.retargetedAnimations[animation.name]) {
//         return this.retargetedAnimations[animation.name];
//       }
      
//       if (this.data.debug) {
//         console.log(`[dtalk-hub-animation] Retargeting animation: ${animation.name}`);
//       }
      
//       // Clone the animation to avoid modifying the original
//       const retargeted = animation.clone();
      
//       // Track which bones are found in our model
//       const foundBoneNames = new Set();
//       const unmappedBoneNames = new Set();
      
//       // Create a mapping of animation track bone names to model bone names
//       const boneMap = {};
      
//       // Get all animation bone names
//       const animBoneNames = new Set();
//       retargeted.tracks.forEach(track => {
//         const parts = track.name.split('.');
//         const boneName = parts[0];
//         animBoneNames.add(boneName);
//       });
      
//       // Get all model bone names as array for easier manipulation
//       const modelBoneNames = Object.keys(this.bones);
      
//       if (this.data.debug) {
//         console.log(`[dtalk-hub-animation] Animation has ${animBoneNames.size} unique bones`);
//         console.log(`[dtalk-hub-animation] Model has ${modelBoneNames.length} bones`);
//       }
      
//       // PHASE 1: Try direct and case-insensitive matches
//       animBoneNames.forEach(animBone => {
//         // Try direct match
//         if (this.bones[animBone]) {
//           boneMap[animBone] = animBone;
//           foundBoneNames.add(animBone);
//           return;
//         }
        
//         // Try case-insensitive match
//         const lowerAnimBone = animBone.toLowerCase();
//         for (const modelBone of modelBoneNames) {
//           if (modelBone.toLowerCase() === lowerAnimBone) {
//             boneMap[animBone] = modelBone;
//             foundBoneNames.add(modelBone);
//             return;
//           }
//         }
//       });
      
//       // PHASE 2: Try to strip common prefixes/suffixes and match
//       const stripPrefixes = (name) => {
//         return name.replace(/^(mixamorig:|mixamo:|char:|character:|rig:|armature:|avatar:|RPM_|Wolf3D_)/i, '');
//       };
      
//       animBoneNames.forEach(animBone => {
//         if (boneMap[animBone]) return; // Skip if already mapped
        
//         const cleanAnimBone = stripPrefixes(animBone).toLowerCase();
        
//         for (const modelBone of modelBoneNames) {
//           const cleanModelBone = stripPrefixes(modelBone).toLowerCase();
          
//           if (cleanModelBone === cleanAnimBone || 
//               modelBone.toLowerCase().endsWith(cleanAnimBone) || 
//               cleanAnimBone.endsWith(cleanModelBone)) {
//             boneMap[animBone] = modelBone;
//             foundBoneNames.add(modelBone);
//             return;
//           }
//         }
//       });
      
//       const IMPORTANT_BONES = {
//         'hips': ['hip', 'pelvis', 'root', 'spine01', 'spine0', 'spine', 'waist'],
//         'spine': ['spine', 'chest', 'torso', 'back'],
//         'head': ['head', 'skull', 'face'],
//         'neck': ['neck'],
//         'leftarm': ['arm.l', 'armL', 'leftarm', 'left_arm', 'l_arm', 'l.arm', 'larm', 'arm_l', 'arm_left'],
//         'rightarm': ['arm.r', 'armR', 'rightarm', 'right_arm', 'r_arm', 'r.arm', 'rarm', 'arm_r', 'arm_right'],
//         'leftforearm': ['lowerarm.l', 'forearm.l', 'forearmL', 'leftforearm', 'left_forearm', 'l_forearm'],
//         'rightforearm': ['lowerarm.r', 'forearm.r', 'forearmR', 'rightforearm', 'right_forearm', 'r_forearm'],
//         'lefthand': ['hand.l', 'handL', 'lefthand', 'left_hand', 'l_hand', 'l.hand', 'lhand', 'hand_l'],
//         'righthand': ['hand.r', 'handR', 'righthand', 'right_hand', 'r_hand', 'r.hand', 'rhand', 'hand_r'],
//         'leftupleg': ['thigh.l', 'upleg.l', 'thighL', 'uplegL', 'leftupleg', 'left_upleg', 'l_upleg'],
//         'rightupleg': ['thigh.r', 'upleg.r', 'thighR', 'uplegR', 'rightupleg', 'right_upleg', 'r_upleg'],
//         'leftleg': ['shin.l', 'leg.l', 'legL', 'leftleg', 'left_leg', 'l_leg', 'l.leg', 'lleg', 'leg_l'],
//         'rightleg': ['shin.r', 'leg.r', 'legR', 'rightleg', 'right_leg', 'r_leg', 'r.leg', 'rleg', 'leg_r'],
//         'leftfoot': ['foot.l', 'footL', 'leftfoot', 'left_foot', 'l_foot', 'l.foot', 'lfoot', 'foot_l'],
//         'rightfoot': ['foot.r', 'footR', 'rightfoot', 'right_foot', 'r_foot', 'r.foot', 'rfoot', 'foot_r']
//       };
      
//       // Build a reverse mapping for lookup
//       const reverseMap = {};
//       Object.entries(IMPORTANT_BONES).forEach(([key, variants]) => {
//         variants.forEach(variant => {
//           reverseMap[variant.toLowerCase()] = key;
//         });
//       });
      
//       // Map remaining animation bones to model bones based on common names
//       animBoneNames.forEach(animBone => {
//         if (boneMap[animBone]) return; // Skip if already mapped
        
//         // Get normalized form
//         const cleanAnimBone = stripPrefixes(animBone).toLowerCase();
//         let category = null;
        
//         // Try to find which category this bone belongs to
//         for (const [variant, cat] of Object.entries(reverseMap)) {
//           if (cleanAnimBone.includes(variant) || variant.includes(cleanAnimBone)) {
//             category = cat;
//             break;
//           }
//         }
        
//         if (category) {
//           // Find model bones in the same category
//           for (const modelBone of modelBoneNames) {
//             const cleanModelBone = stripPrefixes(modelBone).toLowerCase();
            
//             for (const variant of IMPORTANT_BONES[category]) {
//               if (cleanModelBone.includes(variant.toLowerCase()) || 
//                   variant.toLowerCase().includes(cleanModelBone)) {
//                 boneMap[animBone] = modelBone;
//                 foundBoneNames.add(modelBone);
//                 return;
//               }
//             }
//           }
//         }
//       });
      
//       // PHASE 4: Last resort - try to map bones by level in hierarchy
//       // This creates a mapping based on similar position in skeleton hierarchy
//       if (foundBoneNames.size < animBoneNames.size * 0.5) { // If less than 50% mapped
//         if (this.data.debug) {
//           console.log("[dtalk-hub-animation] Using hierarchy-based mapping as fallback");
//         }
        
//         // Get unmapped animation bones
//         const unmappedAnimBones = Array.from(animBoneNames).filter(bone => !boneMap[bone]);
        
//         // Get unused model bones
//         const unusedModelBones = modelBoneNames.filter(bone => !Array.from(foundBoneNames).includes(bone));
        
//         // Simple mapping by name similarity
//         unmappedAnimBones.forEach((animBone, index) => {
//           if (index < unusedModelBones.length) {
//             boneMap[animBone] = unusedModelBones[index];
//             foundBoneNames.add(unusedModelBones[index]);
//           }
//         });
//       }
      
//       // Count unmapped bones
//       animBoneNames.forEach(bone => {
//         if (!boneMap[bone]) {
//           unmappedBoneNames.add(bone);
//         }
//       });
      
//       if (this.data.debug) {
//         console.log(`[dtalk-hub-animation] Bone mapping:`, {
//           found: foundBoneNames.size,
//           unmapped: unmappedBoneNames.size,
//           totalTracks: retargeted.tracks.length
//         });
        
//         if (unmappedBoneNames.size > 0) {
//           console.log("Unmapped bones:", Array.from(unmappedBoneNames).slice(0, 10));
//         }
        
//         if (foundBoneNames.size > 0) {
//           console.log("Sample mappings:", 
//             Object.entries(boneMap).slice(0, 5).map(([k,v]) => `${k} → ${v}`));
//         }
//       }
      
//       // Now retarget the animation tracks using our bone mapping
//       retargeted.tracks = retargeted.tracks.map(track => {
//         const trackClone = track.clone();
//         const parts = track.name.split('.');
//         const boneName = parts[0];
//         const property = parts.slice(1).join('.');
        
//         // If this bone is mapped, update the track name
//         if (boneMap[boneName]) {
//           trackClone.name = `${boneMap[boneName]}.${property}`;
//         }
        
//         return trackClone;
//       });
      
//       // Cache the retargeted animation
//       this.retargetedAnimations[animation.name] = retargeted;
      
//       return retargeted;
//     },
    
//     playAnimation(animName) {
//       if (!this.mixer || !this.animations) {
//         if (this.data.debug) {
//           console.warn("[dtalk-hub-animation] Cannot play animation - mixer or animations not ready");
//         }
        
//         // Store the animation name so we can play it once animations are loaded
//         this.currentAnimation = animName;
//         return false;
//       }
      
//       // Store which animation we're trying to play
//       this.currentAnimation = animName;
      
//       // Update networked-avatar component to sync animation state
//       const networkedAvatar = this.el.closest('[networked-avatar]');
//       if (networkedAvatar) {
//         networkedAvatar.setAttribute('networked-avatar', { 
//           avatar_pose: animName 
//         });
//       }
      
//       // Find the animation by name
//       const anim = this.findAnimation(animName);
      
//       if (!anim) {
//         if (this.data.debug) {
//           console.warn(`[dtalk-hub-animation] Animation not found: ${animName}`);
//         }
        
//         // Important: Don't fade out current animation if we're switching sources
//         // This prevents A-pose during source switches
//         if (!this.animationsLoaded) {
//           return false;
//         }
        
//         // Maintain the current animation instead of reverting to A-pose
//         if (this.currentAction) {
//           return false;
//         }
        
//         // If we have an identity pose saved, revert to it instead of A-pose
//         if (this.identityPose) {
//           this.applyIdentityPose();
//         }
        
//         return false;
//       }
      
//       try {
//         // Retarget the animation if needed
//         const retargetedAnim = this.retargetAnimation(anim);
        
//         // If we already have a current action, fade it out
//         if (this.currentAction) {
//           const prevAction = this.currentAction;
//           prevAction.fadeOut(0.5);
//         }
        
//         // Create the new action
//         const action = this.mixer.clipAction(retargetedAnim);
        
//         // Configure the action
//         action.reset();
//         action.setEffectiveTimeScale(1);
//         action.setEffectiveWeight(1);
//         action.setLoop(THREE.LoopRepeat, Infinity);
//         action.clampWhenFinished = false;
//         action.enabled = true;
//         action.play();
        
//         // Crossfade with previous action if it exists
//         if (this.currentAction) {
//           action.crossFadeFrom(this.currentAction, 0.5, true);
//         }
        
//         this.currentAction = action;
        
//         if (this.data.debug) {
//           console.log(`[dtalk-hub-animation] Started animation: ${anim.name}`);
//         }
        
//         return true;
//       } catch (error) {
//         console.error(`[dtalk-hub-animation] Error playing animation:`, error);
//         return false;
//       }
//     },
    
//     tick(time, deltaTime) {
//       // If not initialized, don't do anything
//       if (!this.initComplete) return;
      
//       // Update the animation mixer
//       if (this.mixer) {
//         // Convert from milliseconds to seconds, capping at a maximum delta
//         const dt = Math.min(deltaTime / 1000, 0.05);
//         this.mixer.update(dt);
//       }
//     },
    
//     remove() {
//       // Clean up
//       if (this.mixer) {
//         this.mixer.stopAllAction();
//       }
      
//       if (this.loadingCheckInterval) {
//         clearInterval(this.loadingCheckInterval);
//       }
      
//       if (this.animationsEntity && this.animationsEntity.parentNode) {
//         this.animationsEntity.parentNode.removeChild(this.animationsEntity);
//       }
      
//       delete window._dtalkAnimDebug;
//     }
//   });

//   // Facial expression mappings from dtalk
//   const FACIAL_EXPRESSIONS = {
//     default: {},
//     smile: {
//         browInnerUp: 0.17,
//         eyeSquintLeft: 0.4,
//         eyeSquintRight: 0.44,
//         noseSneerLeft: 0.1700000727403593,
//         noseSneerRight: 0.14000002836874015,
//         mouthPressLeft: 0.61,
//         mouthPressRight: 0.41000000000000003,
//     },
//     funnyFace: {
//         jawLeft: 0.63,
//         mouthPucker: 0.53,
//         noseSneerLeft: 1,
//         noseSneerRight: 0.39,
//         mouthLeft: 1,
//         eyeLookUpLeft: 1,
//         eyeLookUpRight: 1,
//         cheekPuff: 0.9999924982764238,
//         mouthDimpleLeft: 0.414743888682652,
//         mouthRollLower: 0.32,
//         mouthSmileLeft: 0.35499733688813034,
//         mouthSmileRight: 0.35499733688813034,
//     },
//     sad: {
//         mouthFrownLeft: 1,
//         mouthFrownRight: 1,
//         mouthShrugLower: 0.78341,
//         browInnerUp: 0.452,
//         eyeSquintLeft: 0.72,
//         eyeSquintRight: 0.75,
//         eyeLookDownLeft: 0.5,
//         eyeLookDownRight: 0.5,
//         jawForward: 1,
//     },
//     surprised: {
//         eyeWideLeft: 0.5,
//         eyeWideRight: 0.5,
//         jawOpen: 0,
//         mouthFunnel: 0.2,
//         browInnerUp: 1,
//     },
//     angry: {
//         browDownLeft: 1,
//         browDownRight: 1,
//         eyeSquintLeft: 1,
//         eyeSquintRight: 1,
//         jawForward: 1,
//         jawLeft: 1,
//         mouthShrugLower: 1,
//         noseSneerLeft: 1,
//         noseSneerRight: 0.42,
//         eyeLookDownLeft: 0.16,
//         eyeLookDownRight: 0.16,
//         cheekSquintLeft: 1,
//         cheekSquintRight: 1,
//         mouthClose: 0.23,
//         mouthFunnel: 0.63,
//         mouthDimpleRight: 1,
//     }
//   };
  
//   // Viseme mappings for lip sync
//   const VISEMES = {
//     sil: "viseme_sil",
//     PP: "viseme_PP",
//     FF: "viseme_FF",
//     TH: "viseme_TH",
//     DD: "viseme_DD",
//     kk: "viseme_kk",
//     CH: "viseme_CH",
//     SS: "viseme_SS",
//     nn: "viseme_nn",
//     RR: "viseme_RR",
//     aa: "viseme_aa",
//     E: "viseme_E",
//     I: "viseme_I",
//     O: "viseme_O",
//     U: "viseme_U"
//   };
//   // All supported morph targets
//   const MORPH_TARGETS = [
//     "mouthOpen",
//     "viseme_sil",
//     "viseme_PP",
//     "viseme_FF",
//     "viseme_TH",
//     "viseme_DD",
//     "viseme_kk",
//     "viseme_CH",
//     "viseme_SS",
//     "viseme_nn",
//     "viseme_RR",
//     "viseme_aa",
//     "viseme_E",
//     "viseme_I",
//     "viseme_O",
//     "viseme_U",
//     "mouthSmile",
//     "browDownLeft",
//     "browDownRight",
//     "browInnerUp",
//     "browOuterUpLeft",
//     "browOuterUpRight",
//     "eyeSquintLeft",
//     "eyeSquintRight",
//     "eyeWideLeft",
//     "eyeWideRight",
//     "jawForward",
//     "jawLeft",
//     "jawRight",
//     "mouthFrownLeft",
//     "mouthFrownRight",
//     "mouthPucker",
//     "mouthShrugLower",
//     "mouthShrugUpper",
//     "noseSneerLeft",
//     "noseSneerRight",
//     "mouthLowerDownLeft",
//     "mouthLowerDownRight",
//     "mouthLeft",
//     "mouthRight",
//     "eyeLookDownLeft",
//     "eyeLookDownRight",
//     "eyeLookUpLeft",
//     "eyeLookUpRight",
//     "eyeLookInLeft",
//     "eyeLookInRight",
//     "eyeLookOutLeft",
//     "eyeLookOutRight",
//     "cheekPuff",
//     "cheekSquintLeft",
//     "cheekSquintRight",
//     "jawOpen",
//     "mouthClose",
//     "mouthFunnel",
//     "mouthDimpleLeft",
//     "mouthDimpleRight",
//     "mouthStretchLeft",
//     "mouthStretchRight",
//     "mouthRollLower",
//     "mouthRollUpper",
//     "mouthPressLeft",
//     "mouthPressRight",
//     "mouthUpperUpLeft",
//     "mouthUpperUpRight",
//     "mouthSmileLeft",
//     "mouthSmileRight",
//     "tongueOut",
//     "eyeBlinkLeft",
//     "eyeBlinkRight"
//   ];
  
//   AFRAME.registerComponent("dtalk-facial", {
// schema: {
//     facialExpression: { type: "string", default: "default" },
//     defaultExpression: { type: "string", default: "default" },
//     enableBlink: { type: "boolean", default: true },
//     blinkInterval: { type: "number", default: 5000 },
//     blinkDuration: { type: "number", default: 200 },
//     morphSpeed: { type: "number", default: 0.3 },
//     enableLipSync: { type: "boolean", default: true },
//     debug: { type: "boolean", default: false }
// },

// init() {
//     this.morphTargets = {};
//     this.currentExpression = this.data.defaultExpression;
//     this.blinkState = false;
//     this.visemeState = null;
//     this.lipsyncQueue = [];
//     this.currentAudio = null;
//     this.lastVisemeTime = 0;
//     this.lastBlinkTime = 0;
//     this.activeMorphs = new Set();

//     // Bind methods
//     this.setMorphTarget = this.setMorphTarget.bind(this);
//     this.setExpression = this.setExpression.bind(this);
//     this.setViseme = this.setViseme.bind(this);
//     this.handleLipsync = this.handleLipsync.bind(this);
//     this.updateLipsync = this.updateLipsync.bind(this);
//     this.resetLipSync = this.resetLipSync.bind(this);

//     // Wait for model to load
//     this.el.addEventListener('model-loaded', (evt) => {
//         if (this.data.debug) console.log("Facial: Model loaded, setting up morphs");
//         this.setupMorphTargets(evt.detail.model);
//     });

//     // Also perform periodic checks to find morph targets if model-loaded event is missed
//     this.morphCheckInterval = setInterval(() => {
//         if (Object.keys(this.morphTargets).length === 0 && this.el.object3D) {
//             console.log("Facial: Checking for morph targets via interval");
//             this.setupMorphTargets(this.el.object3D);
//         } else if (Object.keys(this.morphTargets).length > 0) {
//             clearInterval(this.morphCheckInterval);
//         }
//     }, 1000);

//     if (this.data.enableBlink) {
//         this.startBlinking();
//     }
    
//     // Debug helper
//     window._dtalkFacialDebug = {
//         component: this,
//         getMorphTargets: () => this.morphTargets,
//         setExpression: (expr) => this.setExpression(expr),
//         blinkNow: () => this.setBlinkState(true)
//     };
// },

// update(oldData) {
//     // React to facial expression changes
//     if (oldData.facialExpression !== this.data.facialExpression) {
//         this.setExpression(this.data.facialExpression);
//     }
// },

// setupMorphTargets(model) {
//     this.morphTargets = {};
//     let foundMorphs = false;
    
//     model.traverse((node) => {
//         if (node.morphTargetDictionary && node.morphTargetInfluences) {
//             foundMorphs = true;
//             this.morphTargets[node.uuid] = {
//                 node,
//                 dictionary: node.morphTargetDictionary,
//                 influences: node.morphTargetInfluences
//             };

//             if (this.data.debug) {
//                 console.log("Found morph targets on node:", {
//                     name: node.name,
//                     morphs: Object.keys(node.morphTargetDictionary)
//                 });
//             }
//         }
//     });

//     if (!foundMorphs) {
//         if (this.data.debug) {
//             console.warn("No morph targets found in the model");
//         }
//     } else {
//         // Set initial expression
//         this.setExpression(this.data.facialExpression || this.data.defaultExpression);
//     }
// },

// startBlinking() {
//     const scheduleNextBlink = () => {
//         const randomDelay = Math.random() * 3000 + 2000; // 2-5 seconds
//         setTimeout(() => {
//             this.blink();
//             scheduleNextBlink();
//         }, randomDelay);
//     };
    
//     // Start the blinking cycle
//     scheduleNextBlink();
// },

// blink() {
//     if (!this.morphTargets || Object.keys(this.morphTargets).length === 0) return;
    
//     const now = performance.now();
//     if (now - this.lastBlinkTime < 1000) return; // Prevent rapid blinking
    
//     this.setBlinkState(true);
//     this.lastBlinkTime = now;
    
//     setTimeout(() => {
//         this.setBlinkState(false);
//     }, this.data.blinkDuration);
// },

// setMorphTarget(targetName, value, speed = this.data.morphSpeed) {
//     if (!this.morphTargets || Object.keys(this.morphTargets).length === 0) return;
    
//     let appliedSuccessfully = false;

//     Object.values(this.morphTargets).forEach(({ node, dictionary, influences }) => {
//         const index = dictionary[targetName];
//         if (typeof index !== 'undefined') {
//             // Avoid extreme transitions by lerping
//             influences[index] = THREE.MathUtils.lerp(
//                 influences[index],
//                 value,
//                 speed
//             );
//             appliedSuccessfully = true;
            
//             if (value > 0) {
//                 this.activeMorphs.add(targetName);
//             } else {
//                 this.activeMorphs.delete(targetName);
//             }
//         }
//     });

//     if (!appliedSuccessfully && this.data.debug && value > 0) {
//         console.warn(`Failed to find morph target: ${targetName}`);
//     }
// },

// updateLipsync() {
//     if (!this.currentAudio || !this.lipsyncQueue.length) return;
    
//     const currentTime = this.currentAudio.currentTime;
//     let appliedViseme = false;
//     let nextVisemeTime = null;

//     // Find current and next viseme timings
//     for (let i = 0; i < this.lipsyncQueue.length; i++) {
//         const cue = this.lipsyncQueue[i];
//         const nextCue = this.lipsyncQueue[i + 1];
        
//         // Expand the time range slightly to avoid gaps
//         const startTime = Math.max(0, cue.start - 0.02);
//         const endTime = nextCue ? nextCue.start : cue.end + 0.02;

//         if (currentTime >= startTime && currentTime <= endTime) {
//             // Calculate how far we are through this viseme (0-1)
//             const progress = Math.min(1, Math.max(0, (currentTime - startTime) / (endTime - startTime)));
            
//             // Smooth the intensity using a bell curve for more natural transitions
//             const intensity = Math.sin(progress * Math.PI);
            
//             // Apply the viseme
//             const visemeKey = cue.value;
//             if (VISEMES[visemeKey]) {
//                 this.setViseme(visemeKey, intensity);
//                 appliedViseme = true;
                
//                 if (this.data.debug) {
//                     console.log(`Applying viseme ${visemeKey} at time ${currentTime.toFixed(3)}, intensity: ${intensity.toFixed(2)}`);
//                 }
//                 break;
//             }
//         }
        
//         // Keep track of next viseme time for smooth transitions
//         if (currentTime < cue.start && (!nextVisemeTime || cue.start < nextVisemeTime)) {
//             nextVisemeTime = cue.start;
//         }
//     }

//     // If no viseme is active but we're approaching the next one, prepare
//     if (!appliedViseme && nextVisemeTime) {
//         const timeToNext = nextVisemeTime - currentTime;
//         if (timeToNext < 0.1) {
//             this.setViseme('sil', 0.3);
//         } else {
//             this.resetViseme();
//         }
//     }

//     // If nothing applies, reset to neutral
//     if (!appliedViseme && !nextVisemeTime) {
//         this.resetViseme();
//     }
// },

// setViseme(visemeKey, intensity = 1.0) {
//     if (!this.morphTargets || !VISEMES[visemeKey]) return;

//     // Always maintain some minimal mouth movement for realism
//     const baseIntensity = 0.1;
//     const finalIntensity = baseIntensity + (intensity * (1 - baseIntensity));

//     // Apply the viseme with the calculated intensity
//     const morphTarget = VISEMES[visemeKey];
//     this.setMorphTarget(morphTarget, finalIntensity, 0.3);
    
//     // Always add a bit of mouth opening for more natural look
//     this.setMorphTarget('mouthOpen', finalIntensity * 0.4, 0.3);
    
//     this.visemeState = visemeKey;
//     this.currentIntensity = finalIntensity;
// },

// handleLipsync(lipsyncData, audio) {
//     if (!this.data.enableLipSync || !lipsyncData || !lipsyncData.mouthCues) {
//         console.warn("Invalid lipsync data or lip sync disabled");
//         return;
//     }

//     // Pre-process lipsync data to ensure continuous coverage
//     this.lipsyncQueue = [];
//     let lastEnd = 0;

//     lipsyncData.mouthCues.forEach((cue, index) => {
//         const start = parseFloat(cue.start);
//         const end = parseFloat(cue.end);

//         // Fill any gaps with neutral viseme
//         if (start > lastEnd + 0.02) {
//             this.lipsyncQueue.push({
//                 start: lastEnd,
//                 end: start,
//                 value: 'sil',
//                 duration: start - lastEnd
//             });
//         }

//         this.lipsyncQueue.push({
//             start,
//             end,
//             value: cue.value,
//             duration: end - start
//         });

//         lastEnd = end;
//     });

//     // Make sure we cover the entire audio duration
//     if (audio && audio.duration && lastEnd < audio.duration) {
//         this.lipsyncQueue.push({
//             start: lastEnd,
//             end: audio.duration,
//             value: 'sil',
//             duration: audio.duration - lastEnd
//         });
//     }

//     this.currentAudio = audio;
//     this.lastVisemeTime = 0;

//     if (this.data.debug) {
//         console.log("Processed lipsync data:", {
//             totalCues: this.lipsyncQueue.length,
//             audioDuration: audio ? audio.duration : 'unknown',
//             coverage: this.lipsyncQueue.reduce((acc, cue) => acc + cue.duration, 0)
//         });
//     }
    
//     // Make sure we're using the right expression during speech
//     if (this.data.facialExpression) {
//         this.setExpression(this.data.facialExpression);
//     }
// },

// setBlinkState(isBlinking) {
//     this.blinkState = isBlinking;
    
//     // Use a faster transition for blinking to make it look more natural
//     const blinkSpeed = 0.5;
    
//     // Apply symmetric blink to both eyes
//     this.setMorphTarget('eyeBlinkLeft', isBlinking ? 1 : 0, blinkSpeed);
//     this.setMorphTarget('eyeBlinkRight', isBlinking ? 1 : 0, blinkSpeed);
// },

// resetViseme() {
//     Object.values(VISEMES).forEach(viseme => {
//         this.setMorphTarget(viseme, 0, 0.15);
//     });
//     this.setMorphTarget('mouthOpen', 0, 0.15);
//     this.visemeState = null;
// },

// resetAllMorphTargets() {
//     if (!this.morphTargets || Object.keys(this.morphTargets).length === 0) return;
    
//     // Use a lower speed for smoother transitions
//     this.activeMorphs.forEach(target => {
//         this.setMorphTarget(target, 0, 0.5);
//     });
//     this.activeMorphs.clear();
// },

// resetLipSync() {
//     this.lipsyncQueue = [];
//     this.currentAudio = null;
//     this.visemeState = null;
//     this.lastVisemeTime = 0;
//     this.resetViseme();
    
//     // Return to default expression
//     this.setExpression(this.data.defaultExpression);
// },

// setExpression(expressionName) {
//     if (!this.morphTargets || Object.keys(this.morphTargets).length === 0) return;

//     // Get the requested expression or default to neutral
//     const expression = FACIAL_EXPRESSIONS[expressionName] || FACIAL_EXPRESSIONS.default;
    
//     // If changing expressions, reset all morph targets from the previous expression
//     if (this.currentExpression !== expressionName) {
//         const prevExpression = FACIAL_EXPRESSIONS[this.currentExpression] || {};
        
//         // Reset previous expression morph targets
//         Object.keys(prevExpression).forEach(target => {
//             // Only reset if the new expression doesn't use this target
//             if (expression[target] === undefined) {
//                 this.setMorphTarget(target, 0, 0.3);
//             }
//         });
//     }

//     // Apply new expression
//     Object.entries(expression).forEach(([target, value]) => {
//         // Don't override blink state with expression
//         if (target !== 'eyeBlinkLeft' && target !== 'eyeBlinkRight') {
//             this.setMorphTarget(target, value, 0.3);
//         }
//     });

//     this.currentExpression = expressionName;
// },

// tick() {
//     // Update lip sync if active
//     if (this.currentAudio && this.lipsyncQueue.length) {
//         this.updateLipsync();
//     }
// },

// remove() {
//     if (this.blinkInterval) {
//         clearInterval(this.blinkInterval);
//     }
    
//     if (this.morphCheckInterval) {
//         clearInterval(this.morphCheckInterval);
//     }
    
//     this.resetAllMorphTargets();
//     this.resetLipSync();
//     delete window._dtalkFacialDebug;
// }
// });
//   // Export for use in other components
//   if (typeof AFRAME !== 'undefined') {
//       AFRAME.MORPH_TARGETS = MORPH_TARGETS;
//       AFRAME.FACIAL_EXPRESSIONS = FACIAL_EXPRESSIONS;
//       AFRAME.VISEMES = VISEMES;
//   }



// AFRAME.registerComponent("dtalk-skeleton-debug", {
//   init() {
//     this.el.addEventListener("model-loaded", this.analyzeSkeleton.bind(this));
//   },
  
//   analyzeSkeleton(e) {
//     const model = e.detail.model;
//     console.log("Analyzing skeleton structure...");
//     this.printHierarchy(model);
//   },
  
//   printHierarchy(node, level = 0) {
//     const prefix = '  '.repeat(level);
//     console.log(`${prefix}${node.name} [${node.type}]`);
    
//     if (node.isBone) {
//       console.log(`${prefix}└─ Bone Info:`);
//       console.log(`${prefix}   Position:`, node.position.toArray());
//       console.log(`${prefix}   Rotation:`, node.rotation.toArray());
//     }
  
//     if (node.children) {
//       node.children.forEach(child => this.printHierarchy(child, level + 1));
//     }
//   }
//   });

//   AFRAME.registerComponent("dtalk-npc-ik-controller", {
//   schema: {
//     leftEye: { type: "string", default: "LeftEye" },
//     rightEye: { type: "string", default: "RightEye" },
//     head: { type: "string", default: "Head" },
//     neck: { type: "string", default: "Neck" },
//     leftHand: { type: "string", default: "LeftHand" },
//     rightHand: { type: "string", default: "RightHand" },
//     leftArm: { type: "string", default: "LeftArm" },
//     rightArm: { type: "string", default: "RightArm" },
//     leftFoot: { type: "string", default: "LeftFoot" },
//     rightFoot: { type: "string", default: "RightFoot" },
//     chest: { type: "string", default: "Spine" },
//     rotationSpeed: { default: 8 },
//     maxLerpAngle: { default: 90 * THREE.MathUtils.DEG2RAD },
//     alwaysUpdate: { type: "boolean", default: false }
//   },

//   init() {
//     this.skeletonRoot = null;
//     this.bones = {};
//     this.ikRoot = this.findIKRoot(this.el);
//     this.avatar = this.el.object3D;
//     this.skeletonLoaded = false;
    
//     this.el.addEventListener("model-loaded", this.onModelLoaded.bind(this));
//   },

//   findIKRoot(entity) {
//     while (entity && !(entity.components && entity.components["ik-root"])) {
//       entity = entity.parentNode;
//     }
//     return entity && entity.components["ik-root"];
//   },

//   onModelLoaded(event) {
//     if (!event.detail.model) {
//       console.warn("[dtalk-npc-ik-controller] Model loaded event without model");
//       return;
//     }
    
//     this.avatar = event.detail.model;
//     this.skeletonLoaded = true;
//     this.findSkeletonAndBones();
//   },

//   findSkeletonAndBones() {
//     if (!this.avatar) return;
//     this.bones = {};
    
//     const rootNames = ["Armature", "Root", "Hips", "AvatarRoot", "Skeleton"];
    
//     this.avatar.traverse(node => {
//       if (node.isBone || node.type === "Bone") {
//         this.bones[node.name] = node;
//       }
//       if (!this.skeletonRoot && rootNames.includes(node.name)) {
//         this.skeletonRoot = node;
//       }
//     });
    
//     if (!this.skeletonRoot && Object.keys(this.bones).length > 0) {
//       for (const name of ["Hips", "Root", "Pelvis", "mixamorig:Hips", "hip", "SpineBase"]) {
//         if (this.bones[name]) {
//           this.skeletonRoot = this.bones[name];
//           break;
//         }
//       }
//     }
    
//     if (!this.skeletonRoot) {
//       this.skeletonRoot = this.avatar;
//     }
    
//     console.log("[dtalk-npc-ik-controller] Skeleton root found:", this.skeletonRoot.name);
//   },

//   tick(time, dt) {
//     if (!this.ikRoot || !this.skeletonLoaded) {
//       return;
//     }
    
//     const root = this.ikRoot.el.object3D;
//     root.updateMatrices();
    
//     const { camera } = this.ikRoot;
//     camera.object3D.updateMatrix();
    
//     this.updateIK(dt);
//   },
  
//   updateIK(dt) {
//     if (!this.skeletonRoot || !this.avatar) return;
    
//     const { rotationSpeed, maxLerpAngle } = this.data;
//     const cameraForward = new THREE.Matrix4().multiplyMatrices(this.ikRoot.camera.object3D.matrix, new THREE.Matrix4().makeRotationY(Math.PI));
    
//     const cameraYRotation = new THREE.Euler().setFromRotationMatrix(cameraForward, "YXZ");
//     cameraYRotation.x = 0;
//     cameraYRotation.z = 0;
    
//     const cameraYQuaternion = new THREE.Quaternion().setFromEuler(cameraYRotation);
    
//     this.avatar.quaternion.slerpQuaternions(
//       this.avatar.quaternion,
//       cameraYQuaternion,
//       (rotationSpeed * dt) / 1000
//     );
    
//     this.avatar.matrixNeedsUpdate = true;
//   }
// });
  
//   // Avatar DT Prof animations
//   AFRAME.registerComponent("dtalk-hub-animation", {
//     schema: {
//       avatarSrc: { type: "string", default: "#dtalk-avatar-model" },
//       animationSrc: { type: "string", default: "#dtalk-animations" },
//       defaultAnimation: { type: "string", default: "Idle" },
//       animation: { type: "string", default: "Idle" },
//       debug: { type: "boolean", default: true },
//       retargetAnimations: { type: "boolean", default: true },
//       fixAPose: { type: "boolean", default: true }
//     },
    
//     init() {
//       this.mixer = null;
//       this.currentAction = null;
//       this.animations = null;
//       this.avatar = null;
//       this.skeletonRoot = null;
//       this.bones = {};
//       this.skinnedMeshes = [];
//       this.initComplete = false;
//       this.animationsLoaded = false;
//       this.modelLoaded = false;
//       this.retargetedAnimations = {};
//       this.identityPose = null;
//       this.retargeting = this.data.retargetAnimations;
      
//       // Track which animation is currently playing
//       this.currentAnimation = this.data.defaultAnimation;
      
//       // Animation mapping for DTALK animations
//       this.animationMap = {
//         "Idle": ["Idle", "idle", "idle_1", "idle1", "static", "rest", "standing", "stand"],
//         "TalkingOne": ["TalkingOne", "talking_one", "talking1", "talk_1", "talk1", "speak", "speaking"],
//         "TalkingTwo": ["TalkingTwo", "talking_two", "talking2", "talk_2", "talk2", "chat"], 
//         "TalkingThree": ["TalkingThree", "talking_three", "talking3", "talk_3", "talk3", "conversation"],
//         "SadIdle": ["SadIdle", "sad_idle", "sad", "sad1", "unhappy"],
//         "Defeated": ["Defeated", "defeated", "lose", "lost", "failure", "disappointed"],
//         "Angry": ["Angry", "angry", "mad", "upset", "furious", "annoyed"],
//         "Surprised": ["Surprised", "surprised", "shock", "shocked", "amazed", "astonished"],
//         "DismissingGesture": ["DismissingGesture", "dismissing", "dismiss", "wave_off", "hand_gesture"],
//         "ThoughtfulHeadShake": ["ThoughtfulHeadShake", "thoughtful", "headshake", "thinking", "pondering", "consider"]
//       };
      
//       // Listen for model loaded event
//       this.el.addEventListener("model-loaded", this.onAvatarLoaded.bind(this));
      
//       // Load animations
//       this.loadAnimations();
      
//       // Setup loading check interval
//       this.loadingCheckInterval = setInterval(() => {
//         if (!this.initComplete && this.modelLoaded && this.animationsLoaded) {
//           this.setupAnimation();
//         }
//       }, 1000);
      
//       // Debug global access
//       window._dtalkAnimDebug = {
//         component: this,
//         getAnimations: () => this.animations ? this.animations.map(a => a.name) : [],
//         playAnimation: (name) => this.playAnimation(name),
//         bones: this.bones,
//         forceRetarget: () => {
//           this.retargetedAnimations = {};
//           this.retargeting = true;
//           return this.playAnimation(this.currentAnimation);
//         },
//         forceSetup: () => this.setupAnimation(true)
//       };
      
//       if (this.data.debug) {
//         console.log("[dtalk-hub-animation] Initialized", {
//           avatarSrc: this.data.avatarSrc,
//           animationSrc: this.data.animationSrc
//         });
//       }
//     },
    
//     loadAnimations() {
//       // Store original animation source for later reference
//       this.originalAnimSrc = this.data.animationSrc;
//       const animSrc = this.data.animationSrc;
      
//       if (this.data.debug) {
//         console.log(`[dtalk-hub-animation] Loading animations from source: ${animSrc}`);
//       }
      
//       // Check if the animSrc element already exists and has animations
//       const animElement = document.querySelector(animSrc);
//       if (animElement && animElement.object3D && animElement.object3D.animations) {
//         this.animations = animElement.object3D.animations;
//         this.animationsLoaded = true;
        
//         if (this.data.debug) {
//           console.log(`[dtalk-hub-animation] Loaded ${this.animations.length} animations directly:`, 
//             this.animations.map(a => a.name).join(", "));
//         }
//         return;
//       }
      
//       // Create a new entity to load animations
//       this.animationsEntity = document.createElement('a-entity');
//       this.animationsEntity.setAttribute('gltf-model-plus', {
//         src: animSrc,
//         inflate: true
//       });
//       this.animationsEntity.setAttribute('visible', false);
//       this.animationsEntity.addEventListener('model-loaded', (event) => {
//         if (event.detail && event.detail.model && event.detail.model.animations) {
//           this.animations = event.detail.model.animations;
          
//           if (this.data.debug) {
//             console.log(`[dtalk-hub-animation] Loaded ${this.animations.length} animations:`, 
//               this.animations.map(a => a.name).join(", "));
//           }
          
//           this.animationsLoaded = true;
          
//           // Try to setup animation if model is already loaded
//           if (this.modelLoaded) {
//             this.setupAnimation();
//           }
//         } else {
//           console.warn("[dtalk-hub-animation] No animations found in model");
//         }
//       });
      
//       // Add to scene temporarily
//       this.el.sceneEl.appendChild(this.animationsEntity);
//     },

//     switchAnimationSource(newSrc) {
//       if (this.data.animationSrc === newSrc) return; // Already using this source
      
//       if (this.data.debug) {
//         console.log(`[dtalk-hub-animation] Switching animation source to: ${newSrc}`);
//       }
      
//       // Clean up old animation entity if it exists
//       if (this.animationsEntity && this.animationsEntity.parentNode) {
//         this.animationsEntity.parentNode.removeChild(this.animationsEntity);
//       }
      
//       // Update the animation source
//       this.el.setAttribute('dtalk-hub-animation', 'animationSrc', newSrc);
      
//       // Reset animation loading state
//       this.animations = null;
//       this.animationsLoaded = false;
      
//       // Load the new animations
//       this.loadAnimations();
      
//       // Set up a check for when animations are loaded
//       const checkAnimsLoaded = () => {
//         if (this.animationsLoaded) {
//           // Animations loaded, try to play the desired animation
//           const animToPlay = this.currentAnimation || this.data.defaultAnimation;
          
//           if (this.data.debug) {
//             console.log(`[dtalk-hub-animation] New animations loaded, playing: ${animToPlay}`);
//           }
          
//           this.playAnimation(animToPlay);
//         } else {
//           // Check again in a bit
//           setTimeout(checkAnimsLoaded, 100);
//         }
//       };
      
//       // Start checking
//       checkAnimsLoaded();
//     },
    
//     onAnimationsLoaded(event) {
//       // Get animations either from the event or from the entity
//       if (event && event.detail && event.detail.model && event.detail.model.animations) {
//         this.animations = event.detail.model.animations;
//       } else if (this.animationsEntity && this.animationsEntity.object3D && 
//                  this.animationsEntity.object3D.animations) {
//         this.animations = this.animationsEntity.object3D.animations;
//       }
      
//       if (this.animations && this.animations.length > 0) {
//         if (this.data.debug) {
//           console.log("[dtalk-hub-animation] Animations loaded:", 
//             this.animations.map(a => a.name).join(", "));
//         }
        
//         this.animationsLoaded = true;
        
//         // Attempt setup if model is also loaded
//         if (this.modelLoaded) {
//           this.setupAnimation();
//         }
//       } else {
//         console.warn("[dtalk-hub-animation] No animations found");
//       }
//     },
    
//     onAvatarLoaded(event) {
//       if (!event.detail.model) {
//         console.warn("[dtalk-hub-animation] Model loaded event without model");
//         return;
//       }
      
//       this.avatar = event.detail.model;
//       this.modelLoaded = true;
      
//       if (this.data.debug) {
//         console.log("[dtalk-hub-animation] Avatar loaded:", this.avatar);
//       }
      
//       // Find the skeleton root and bones for animation
//       this.findSkeletonAndBones();
      
//       // Save the identity pose if requested
//       if (this.data.fixAPose) {
//         this.saveIdentityPose();
//       }
      
//       // Try to setup animation if we have both avatar and animations
//       if (this.animationsLoaded) {
//         this.setupAnimation();
//       }
//     },
    
//     findSkeletonAndBones() {
//       if (!this.avatar) return;
      
//       // Reset collections
//       this.bones = {};
//       this.skinnedMeshes = [];
      
//       // Look for common skeleton root names
//       const rootNames = ['Armature', 'Root', 'Hips', 'AvatarRoot', 'Skeleton'];
      
//       this.avatar.traverse(node => {
//         // Store any skinned mesh
//         if (node.isSkinnedMesh) {
//           this.skinnedMeshes.push(node);
          
//           // Extract bones from the skeleton
//           if (node.skeleton && node.skeleton.bones) {
//             node.skeleton.bones.forEach(bone => {
//               this.bones[bone.name] = bone;
//             });
//           }
//         }
        
//         // Store bones directly
//         if (node.isBone || node.type === 'Bone') {
//           this.bones[node.name] = node;
//         }
        
//         // Check for known root names
//         if (!this.skeletonRoot && rootNames.includes(node.name)) {
//           this.skeletonRoot = node;
//           if (this.data.debug) {
//             console.log(`[dtalk-hub-animation] Found skeleton root by name: ${node.name}`);
//           }
//         }
//       });
      
//       // If no skeleton root found yet, try to find it from bones
//       if (!this.skeletonRoot && Object.keys(this.bones).length > 0) {
//         // Look for common root bone names
//         for (const name of ['Hips', 'Root', 'Pelvis', 'mixamorig:Hips', 'hip', 'SpineBase']) {
//           if (this.bones[name]) {
//             this.skeletonRoot = this.bones[name];
//             if (this.data.debug) {
//               console.log(`[dtalk-hub-animation] Found skeleton root by bone name: ${name}`);
//             }
//             break;
//           }
//         }
        
//         // If still no root found, try to find the topmost bone
//         if (!this.skeletonRoot) {
//           for (const bone of Object.values(this.bones)) {
//             // Find a bone that has no bone parent or its parent is the avatar
//             if (!bone.parent || !this.bones[bone.parent.name]) {
//               this.skeletonRoot = bone;
//               if (this.data.debug) {
//                 console.log(`[dtalk-hub-animation] Found skeleton root as topmost bone: ${bone.name}`);
//               }
//               break;
//             }
//           }
//         }
//       }
      
//       // If no skeleton root found, use the avatar itself
//       if (!this.skeletonRoot) {
//         this.skeletonRoot = this.avatar;
//         if (this.data.debug) {
//           console.log(`[dtalk-hub-animation] Using avatar as skeleton root`);
//         }
//       }
      
//       if (this.data.debug) {
//         console.log(`[dtalk-hub-animation] Found ${Object.keys(this.bones).length} bones and ${this.skinnedMeshes.length} skinned meshes`);
//       }
//     },
    
//     saveIdentityPose() {
//       if (!this.bones || Object.keys(this.bones).length === 0) return;
      
//       this.identityPose = {};
      
//       // Save the current rotation of each bone
//       Object.entries(this.bones).forEach(([name, bone]) => {
//         if (bone.quaternion) {
//           this.identityPose[name] = {
//             quaternion: bone.quaternion.clone(),
//             position: bone.position.clone()
//           };
//         }
//       });
      
//       if (this.data.debug) {
//         console.log(`[dtalk-hub-animation] Saved identity pose for ${Object.keys(this.identityPose).length} bones`);
//       }
//     },
    
//     setupAnimation(forceSetup = false) {
//       // We need both the avatar and animations to proceed
//       if (!this.avatar || !this.animations || this.animations.length === 0) {
//         return;
//       }
      
//       // Skip if already initialized unless forced
//       if (this.initComplete && !forceSetup) {
//         return;
//       }
      
//       if (!this.skeletonRoot) {
//         this.findSkeletonAndBones();
//       }
      
//       // Create animation mixer using the skeleton root
//       try {
//         if (this.mixer) {
//           // Stop any existing actions
//           this.mixer.stopAllAction();
//         }
        
//         this.mixer = new THREE.AnimationMixer(this.skeletonRoot);
        
//         if (this.data.debug) {
//           console.log(`[dtalk-hub-animation] Created animation mixer for: ${this.skeletonRoot.name || 'unnamed'}`);
//         }
        
//         // Clear any retargeted animations cache when recreating the mixer
//         this.retargetedAnimations = {};
        
//         // Play default animation immediately
//         setTimeout(() => {
//           this.playAnimation(this.data.defaultAnimation);
//         }, 100);
        
//         this.initComplete = true;
        
//         // Clear the loading check interval
//         if (this.loadingCheckInterval) {
//           clearInterval(this.loadingCheckInterval);
//           this.loadingCheckInterval = null;
//         }
//       } catch (error) {
//         console.error("[dtalk-hub-animation] Error setting up animation:", error);
//       }
//     },
    
//     update(oldData) {
//       // Force Idle animation, preventing any other animation changes
//       if (this.currentAnimation !== "Idle") {
//         this.playAnimation("Idle");
//       }
//     },
    
//     findAnimation(animName) {
//       if (!this.animations) return null;
      
//       // Always prioritize Idle animation
//       const variations = ["Idle", "idle", "idle_1", "idle1", "static", "rest", "standing", "stand"];
      
//       // Try exact match first
//       let found = this.animations.find(anim => 
//         variations.some(variation => 
//           anim.name.toLowerCase() === variation.toLowerCase()
//         )
//       );
      
//       // If no Idle animation found, use the first available animation
//       if (!found && this.animations.length > 0) {
//         if (this.data.debug) {
//           console.warn(`[dtalk-hub-animation] No Idle animation found, using first available animation`);
//         }
//         found = this.animations[0];
//       }
      
//       return found;
//     },
    
//     retargetAnimation(animation) {
//       // If retargeting is disabled or we don't have enough bones, skip retargeting
//       if (!this.retargeting || !animation || !animation.tracks || 
//           Object.keys(this.bones).length === 0) {
//         return animation;
//       }
      
//       // Check if we already retargeted this animation
//       if (this.retargetedAnimations[animation.name]) {
//         return this.retargetedAnimations[animation.name];
//       }
      
//       if (this.data.debug) {
//         console.log(`[dtalk-hub-animation] Retargeting animation: ${animation.name}`);
//       }
      
//       // Clone the animation to avoid modifying the original
//       const retargeted = animation.clone();
      
//       // Track which bones are found in our model
//       const foundBoneNames = new Set();
//       const unmappedBoneNames = new Set();
      
//       // Create a mapping of animation track bone names to model bone names
//       const boneMap = {};
      
//       // Get all animation bone names
//       const animBoneNames = new Set();
//       retargeted.tracks.forEach(track => {
//         const parts = track.name.split('.');
//         const boneName = parts[0];
//         animBoneNames.add(boneName);
//       });
      
//       // Get all model bone names as array for easier manipulation
//       const modelBoneNames = Object.keys(this.bones);
      
//       if (this.data.debug) {
//         console.log(`[dtalk-hub-animation] Animation has ${animBoneNames.size} unique bones`);
//         console.log(`[dtalk-hub-animation] Model has ${modelBoneNames.length} bones`);
//       }
      
//       // PHASE 1: Try direct and case-insensitive matches
//       animBoneNames.forEach(animBone => {
//         // Try direct match
//         if (this.bones[animBone]) {
//           boneMap[animBone] = animBone;
//           foundBoneNames.add(animBone);
//           return;
//         }
        
//         // Try case-insensitive match
//         const lowerAnimBone = animBone.toLowerCase();
//         for (const modelBone of modelBoneNames) {
//           if (modelBone.toLowerCase() === lowerAnimBone) {
//             boneMap[animBone] = modelBone;
//             foundBoneNames.add(modelBone);
//             return;
//           }
//         }
//       });
      
//       // PHASE 2: Try to strip common prefixes/suffixes and match
//       const stripPrefixes = (name) => {
//         return name.replace(/^(mixamorig:|mixamo:|char:|character:|rig:|armature:|avatar:|RPM_|Wolf3D_)/i, '');
//       };
      
//       animBoneNames.forEach(animBone => {
//         if (boneMap[animBone]) return; // Skip if already mapped
        
//         const cleanAnimBone = stripPrefixes(animBone).toLowerCase();
        
//         for (const modelBone of modelBoneNames) {
//           const cleanModelBone = stripPrefixes(modelBone).toLowerCase();
          
//           if (cleanModelBone === cleanAnimBone || 
//               modelBone.toLowerCase().endsWith(cleanAnimBone) || 
//               cleanAnimBone.endsWith(cleanModelBone)) {
//             boneMap[animBone] = modelBone;
//             foundBoneNames.add(modelBone);
//             return;
//           }
//         }
//       });
      
//       const IMPORTANT_BONES = {
//         'hips': ['hip', 'pelvis', 'root', 'spine01', 'spine0', 'spine', 'waist'],
//         'spine': ['spine', 'chest', 'torso', 'back'],
//         'head': ['head', 'skull', 'face'],
//         'neck': ['neck'],
//         'leftarm': ['arm.l', 'armL', 'leftarm', 'left_arm', 'l_arm', 'l.arm', 'larm', 'arm_l', 'arm_left'],
//         'rightarm': ['arm.r', 'armR', 'rightarm', 'right_arm', 'r_arm', 'r.arm', 'rarm', 'arm_r', 'arm_right'],
//         'leftforearm': ['lowerarm.l', 'forearm.l', 'forearmL', 'leftforearm', 'left_forearm', 'l_forearm'],
//         'rightforearm': ['lowerarm.r', 'forearm.r', 'forearmR', 'rightforearm', 'right_forearm', 'r_forearm'],
//         'lefthand': ['hand.l', 'handL', 'lefthand', 'left_hand', 'l_hand', 'l.hand', 'lhand', 'hand_l'],
//         'righthand': ['hand.r', 'handR', 'righthand', 'right_hand', 'r_hand', 'r.hand', 'rhand', 'hand_r'],
//         'leftupleg': ['thigh.l', 'upleg.l', 'thighL', 'uplegL', 'leftupleg', 'left_upleg', 'l_upleg'],
//         'rightupleg': ['thigh.r', 'upleg.r', 'thighR', 'uplegR', 'rightupleg', 'right_upleg', 'r_upleg'],
//         'leftleg': ['shin.l', 'leg.l', 'legL', 'leftleg', 'left_leg', 'l_leg', 'l.leg', 'lleg', 'leg_l'],
//         'rightleg': ['shin.r', 'leg.r', 'legR', 'rightleg', 'right_leg', 'r_leg', 'r.leg', 'rleg', 'leg_r'],
//         'leftfoot': ['foot.l', 'footL', 'leftfoot', 'left_foot', 'l_foot', 'l.foot', 'lfoot', 'foot_l'],
//         'rightfoot': ['foot.r', 'footR', 'rightfoot', 'right_foot', 'r_foot', 'r.foot', 'rfoot', 'foot_r']
//       };
      
//       // Build a reverse mapping for lookup
//       const reverseMap = {};
//       Object.entries(IMPORTANT_BONES).forEach(([key, variants]) => {
//         variants.forEach(variant => {
//           reverseMap[variant.toLowerCase()] = key;
//         });
//       });
      
//       // Map remaining animation bones to model bones based on common names
//       animBoneNames.forEach(animBone => {
//         if (boneMap[animBone]) return; // Skip if already mapped
        
//         // Get normalized form
//         const cleanAnimBone = stripPrefixes(animBone).toLowerCase();
//         let category = null;
        
//         // Try to find which category this bone belongs to
//         for (const [variant, cat] of Object.entries(reverseMap)) {
//           if (cleanAnimBone.includes(variant) || variant.includes(cleanAnimBone)) {
//             category = cat;
//             break;
//           }
//         }
        
//         if (category) {
//           // Find model bones in the same category
//           for (const modelBone of modelBoneNames) {
//             const cleanModelBone = stripPrefixes(modelBone).toLowerCase();
            
//             for (const variant of IMPORTANT_BONES[category]) {
//               if (cleanModelBone.includes(variant.toLowerCase()) || 
//                   variant.toLowerCase().includes(cleanModelBone)) {
//                 boneMap[animBone] = modelBone;
//                 foundBoneNames.add(modelBone);
//                 return;
//               }
//             }
//           }
//         }
//       });
      
//       // PHASE 4: Last resort - try to map bones by level in hierarchy
//       // This creates a mapping based on similar position in skeleton hierarchy
//       if (foundBoneNames.size < animBoneNames.size * 0.5) { // If less than 50% mapped
//         if (this.data.debug) {
//           console.log("[dtalk-hub-animation] Using hierarchy-based mapping as fallback");
//         }
        
//         // Get unmapped animation bones
//         const unmappedAnimBones = Array.from(animBoneNames).filter(bone => !boneMap[bone]);
        
//         // Get unused model bones
//         const unusedModelBones = modelBoneNames.filter(bone => !Array.from(foundBoneNames).includes(bone));
        
//         // Simple mapping by name similarity
//         unmappedAnimBones.forEach((animBone, index) => {
//           if (index < unusedModelBones.length) {
//             boneMap[animBone] = unusedModelBones[index];
//             foundBoneNames.add(unusedModelBones[index]);
//           }
//         });
//       }
      
//       // Count unmapped bones
//       animBoneNames.forEach(bone => {
//         if (!boneMap[bone]) {
//           unmappedBoneNames.add(bone);
//         }
//       });
      
//       if (this.data.debug) {
//         console.log(`[dtalk-hub-animation] Bone mapping:`, {
//           found: foundBoneNames.size,
//           unmapped: unmappedBoneNames.size,
//           totalTracks: retargeted.tracks.length
//         });
        
//         if (unmappedBoneNames.size > 0) {
//           console.log("Unmapped bones:", Array.from(unmappedBoneNames).slice(0, 10));
//         }
        
//         if (foundBoneNames.size > 0) {
//           console.log("Sample mappings:", 
//             Object.entries(boneMap).slice(0, 5).map(([k,v]) => `${k} → ${v}`));
//         }
//       }
      
//       // Now retarget the animation tracks using our bone mapping
//       retargeted.tracks = retargeted.tracks.map(track => {
//         const trackClone = track.clone();
//         const parts = track.name.split('.');
//         const boneName = parts[0];
//         const property = parts.slice(1).join('.');
        
//         // If this bone is mapped, update the track name
//         if (boneMap[boneName]) {
//           trackClone.name = `${boneMap[boneName]}.${property}`;
//         }
        
//         return trackClone;
//       });
      
//       // Cache the retargeted animation
//       this.retargetedAnimations[animation.name] = retargeted;
      
//       return retargeted;
//     },
    
//     playAnimation(animName = "Idle") {
//       // Force Idle animation
//       animName = "Idle";
      
//       if (!this.mixer || !this.animations) {
//         if (this.data.debug) {
//           console.warn("[dtalk-hub-animation] Cannot play animation - mixer or animations not ready");
//         }
        
//         // Store the animation name so we can play it once animations are loaded
//         this.currentAnimation = animName;
//         return false;
//       }
      
//       // Always set to Idle
//       this.currentAnimation = "Idle";
      
//       // Find the Idle animation
//       const anim = this.findAnimation("Idle");
      
//       if (!anim) {
//         if (this.data.debug) {
//           console.warn(`[dtalk-hub-animation] Idle animation not found`);
//         }
//         return false;
//       }
      
//       try {
//         // Retarget the animation if needed
//         const retargetedAnim = this.retargetAnimation(anim);
        
//         // If we already have a current action, fade it out
//         if (this.currentAction) {
//           const prevAction = this.currentAction;
//           prevAction.fadeOut(0.5);
//         }
        
//         // Create the new action
//         const action = this.mixer.clipAction(retargetedAnim);
        
//         // Configure the action
//         action.reset();
//         action.setEffectiveTimeScale(1);
//         action.setEffectiveWeight(1);
//         action.setLoop(THREE.LoopRepeat, Infinity);
//         action.clampWhenFinished = false;
//         action.enabled = true;
//         action.play();
        
//         // Crossfade with previous action if it exists
//         if (this.currentAction) {
//           action.crossFadeFrom(this.currentAction, 0.5, true);
//         }
        
//         this.currentAction = action;
        
//         if (this.data.debug) {
//           console.log(`[dtalk-hub-animation] Started Idle animation`);
//         }
        
//         return true;
//       } catch (error) {
//         console.error(`[dtalk-hub-animation] Error playing animation:`, error);
//         return false;
//       }
//     },
    
//     tick(time, deltaTime) {
//       // If not initialized, don't do anything
//       if (!this.initComplete) return;
      
//       // Update the animation mixer
//       if (this.mixer) {
//         // Convert from milliseconds to seconds, capping at a maximum delta
//         const dt = Math.min(deltaTime / 1000, 0.05);
//         this.mixer.update(dt);
//       }
//     },
    
//     remove() {
//       // Clean up
//       if (this.mixer) {
//         this.mixer.stopAllAction();
//       }
      
//       if (this.loadingCheckInterval) {
//         clearInterval(this.loadingCheckInterval);
//       }
      
//       if (this.animationsEntity && this.animationsEntity.parentNode) {
//         this.animationsEntity.parentNode.removeChild(this.animationsEntity);
//       }
      
//       delete window._dtalkAnimDebug;
//     }
//   });

//   // Facial expression mappings from dtalk
//   const FACIAL_EXPRESSIONS = {
//     default: {},
//     smile: {
//         browInnerUp: 0.17,
//         eyeSquintLeft: 0.4,
//         eyeSquintRight: 0.44,
//         noseSneerLeft: 0.1700000727403593,
//         noseSneerRight: 0.14000002836874015,
//         mouthPressLeft: 0.61,
//         mouthPressRight: 0.41000000000000003,
//     },
//     funnyFace: {
//         jawLeft: 0.63,
//         mouthPucker: 0.53,
//         noseSneerLeft: 1,
//         noseSneerRight: 0.39,
//         mouthLeft: 1,
//         eyeLookUpLeft: 1,
//         eyeLookUpRight: 1,
//         cheekPuff: 0.9999924982764238,
//         mouthDimpleLeft: 0.414743888682652,
//         mouthRollLower: 0.32,
//         mouthSmileLeft: 0.35499733688813034,
//         mouthSmileRight: 0.35499733688813034,
//     },
//     sad: {
//         mouthFrownLeft: 1,
//         mouthFrownRight: 1,
//         mouthShrugLower: 0.78341,
//         browInnerUp: 0.452,
//         eyeSquintLeft: 0.72,
//         eyeSquintRight: 0.75,
//         eyeLookDownLeft: 0.5,
//         eyeLookDownRight: 0.5,
//         jawForward: 1,
//     },
//     surprised: {
//         eyeWideLeft: 0.5,
//         eyeWideRight: 0.5,
//         jawOpen: 0,
//         mouthFunnel: 0.2,
//         browInnerUp: 1,
//     },
//     angry: {
//         browDownLeft: 1,
//         browDownRight: 1,
//         eyeSquintLeft: 1,
//         eyeSquintRight: 1,
//         jawForward: 1,
//         jawLeft: 1,
//         mouthShrugLower: 1,
//         noseSneerLeft: 1,
//         noseSneerRight: 0.42,
//         eyeLookDownLeft: 0.16,
//         eyeLookDownRight: 0.16,
//         cheekSquintLeft: 1,
//         cheekSquintRight: 1,
//         mouthClose: 0.23,
//         mouthFunnel: 0.63,
//         mouthDimpleRight: 1,
//     }
//   };
  
//   // Viseme mappings for lip sync
//   const VISEMES = {
//     sil: "viseme_sil",
//     PP: "viseme_PP",
//     FF: "viseme_FF",
//     TH: "viseme_TH",
//     DD: "viseme_DD",
//     kk: "viseme_kk",
//     CH: "viseme_CH",
//     SS: "viseme_SS",
//     nn: "viseme_nn",
//     RR: "viseme_RR",
//     aa: "viseme_aa",
//     E: "viseme_E",
//     I: "viseme_I",
//     O: "viseme_O",
//     U: "viseme_U"
//   };
//   // All supported morph targets
//   const MORPH_TARGETS = [
//     "mouthOpen",
//     "viseme_sil",
//     "viseme_PP",
//     "viseme_FF",
//     "viseme_TH",
//     "viseme_DD",
//     "viseme_kk",
//     "viseme_CH",
//     "viseme_SS",
//     "viseme_nn",
//     "viseme_RR",
//     "viseme_aa",
//     "viseme_E",
//     "viseme_I",
//     "viseme_O",
//     "viseme_U",
//     "mouthSmile",
//     "browDownLeft",
//     "browDownRight",
//     "browInnerUp",
//     "browOuterUpLeft",
//     "browOuterUpRight",
//     "eyeSquintLeft",
//     "eyeSquintRight",
//     "eyeWideLeft",
//     "eyeWideRight",
//     "jawForward",
//     "jawLeft",
//     "jawRight",
//     "mouthFrownLeft",
//     "mouthFrownRight",
//     "mouthPucker",
//     "mouthShrugLower",
//     "mouthShrugUpper",
//     "noseSneerLeft",
//     "noseSneerRight",
//     "mouthLowerDownLeft",
//     "mouthLowerDownRight",
//     "mouthLeft",
//     "mouthRight",
//     "eyeLookDownLeft",
//     "eyeLookDownRight",
//     "eyeLookUpLeft",
//     "eyeLookUpRight",
//     "eyeLookInLeft",
//     "eyeLookInRight",
//     "eyeLookOutLeft",
//     "eyeLookOutRight",
//     "cheekPuff",
//     "cheekSquintLeft",
//     "cheekSquintRight",
//     "jawOpen",
//     "mouthClose",
//     "mouthFunnel",
//     "mouthDimpleLeft",
//     "mouthDimpleRight",
//     "mouthStretchLeft",
//     "mouthStretchRight",
//     "mouthRollLower",
//     "mouthRollUpper",
//     "mouthPressLeft",
//     "mouthPressRight",
//     "mouthUpperUpLeft",
//     "mouthUpperUpRight",
//     "mouthSmileLeft",
//     "mouthSmileRight",
//     "tongueOut",
//     "eyeBlinkLeft",
//     "eyeBlinkRight"
//   ];
  
//   AFRAME.registerComponent("dtalk-facial", {
// schema: {
//     facialExpression: { type: "string", default: "default" },
//     defaultExpression: { type: "string", default: "default" },
//     enableBlink: { type: "boolean", default: true },
//     blinkInterval: { type: "number", default: 5000 },
//     blinkDuration: { type: "number", default: 200 },
//     morphSpeed: { type: "number", default: 0.3 },
//     enableLipSync: { type: "boolean", default: true },
//     debug: { type: "boolean", default: false }
// },

// init() {
//     this.morphTargets = {};
//     this.currentExpression = this.data.defaultExpression;
//     this.blinkState = false;
//     this.visemeState = null;
//     this.lipsyncQueue = [];
//     this.currentAudio = null;
//     this.lastVisemeTime = 0;
//     this.lastBlinkTime = 0;
//     this.activeMorphs = new Set();

//     // Bind methods
//     this.setMorphTarget = this.setMorphTarget.bind(this);
//     this.setExpression = this.setExpression.bind(this);
//     this.setViseme = this.setViseme.bind(this);
//     this.handleLipsync = this.handleLipsync.bind(this);
//     this.updateLipsync = this.updateLipsync.bind(this);
//     this.resetLipSync = this.resetLipSync.bind(this);

//     // Wait for model to load
//     this.el.addEventListener('model-loaded', (evt) => {
//         if (this.data.debug) console.log("Facial: Model loaded, setting up morphs");
//         this.setupMorphTargets(evt.detail.model);
//     });

//     // Also perform periodic checks to find morph targets if model-loaded event is missed
//     this.morphCheckInterval = setInterval(() => {
//         if (Object.keys(this.morphTargets).length === 0 && this.el.object3D) {
//             console.log("Facial: Checking for morph targets via interval");
//             this.setupMorphTargets(this.el.object3D);
//         } else if (Object.keys(this.morphTargets).length > 0) {
//             clearInterval(this.morphCheckInterval);
//         }
//     }, 1000);

//     if (this.data.enableBlink) {
//         this.startBlinking();
//     }
    
//     // Debug helper
//     window._dtalkFacialDebug = {
//         component: this,
//         getMorphTargets: () => this.morphTargets,
//         setExpression: (expr) => this.setExpression(expr),
//         blinkNow: () => this.setBlinkState(true)
//     };
// },

// update(oldData) {
//     // React to facial expression changes
//     if (oldData.facialExpression !== this.data.facialExpression) {
//         this.setExpression(this.data.facialExpression);
//     }
// },

// setupMorphTargets(model) {
//     this.morphTargets = {};
//     let foundMorphs = false;
    
//     model.traverse((node) => {
//         if (node.morphTargetDictionary && node.morphTargetInfluences) {
//             foundMorphs = true;
//             this.morphTargets[node.uuid] = {
//                 node,
//                 dictionary: node.morphTargetDictionary,
//                 influences: node.morphTargetInfluences
//             };

//             if (this.data.debug) {
//                 console.log("Found morph targets on node:", {
//                     name: node.name,
//                     morphs: Object.keys(node.morphTargetDictionary)
//                 });
//             }
//         }
//     });

//     if (!foundMorphs) {
//         if (this.data.debug) {
//             console.warn("No morph targets found in the model");
//         }
//     } else {
//         // Set initial expression
//         this.setExpression(this.data.facialExpression || this.data.defaultExpression);
//     }
// },

// startBlinking() {
//     const scheduleNextBlink = () => {
//         const randomDelay = Math.random() * 3000 + 2000; // 2-5 seconds
//         setTimeout(() => {
//             this.blink();
//             scheduleNextBlink();
//         }, randomDelay);
//     };
    
//     // Start the blinking cycle
//     scheduleNextBlink();
// },

// blink() {
//     if (!this.morphTargets || Object.keys(this.morphTargets).length === 0) return;
    
//     const now = performance.now();
//     if (now - this.lastBlinkTime < 1000) return; // Prevent rapid blinking
    
//     this.setBlinkState(true);
//     this.lastBlinkTime = now;
    
//     setTimeout(() => {
//         this.setBlinkState(false);
//     }, this.data.blinkDuration);
// },

// setMorphTarget(targetName, value, speed = this.data.morphSpeed) {
//     if (!this.morphTargets || Object.keys(this.morphTargets).length === 0) return;
    
//     let appliedSuccessfully = false;

//     Object.values(this.morphTargets).forEach(({ node, dictionary, influences }) => {
//         const index = dictionary[targetName];
//         if (typeof index !== 'undefined') {
//             // Avoid extreme transitions by lerping
//             influences[index] = THREE.MathUtils.lerp(
//                 influences[index],
//                 value,
//                 speed
//             );
//             appliedSuccessfully = true;
            
//             if (value > 0) {
//                 this.activeMorphs.add(targetName);
//             } else {
//                 this.activeMorphs.delete(targetName);
//             }
//         }
//     });

//     if (!appliedSuccessfully && this.data.debug && value > 0) {
//         console.warn(`Failed to find morph target: ${targetName}`);
//     }
// },

// updateLipsync() {
//     if (!this.currentAudio || !this.lipsyncQueue.length) return;
    
//     const currentTime = this.currentAudio.currentTime;
//     let appliedViseme = false;
//     let nextVisemeTime = null;

//     // Find current and next viseme timings
//     for (let i = 0; i < this.lipsyncQueue.length; i++) {
//         const cue = this.lipsyncQueue[i];
//         const nextCue = this.lipsyncQueue[i + 1];
        
//         // Expand the time range slightly to avoid gaps
//         const startTime = Math.max(0, cue.start - 0.02);
//         const endTime = nextCue ? nextCue.start : cue.end + 0.02;

//         if (currentTime >= startTime && currentTime <= endTime) {
//             // Calculate how far we are through this viseme (0-1)
//             const progress = Math.min(1, Math.max(0, (currentTime - startTime) / (endTime - startTime)));
            
//             // Smooth the intensity using a bell curve for more natural transitions
//             const intensity = Math.sin(progress * Math.PI);
            
//             // Apply the viseme
//             const visemeKey = cue.value;
//             if (VISEMES[visemeKey]) {
//                 this.setViseme(visemeKey, intensity);
//                 appliedViseme = true;
                
//                 if (this.data.debug) {
//                     console.log(`Applying viseme ${visemeKey} at time ${currentTime.toFixed(3)}, intensity: ${intensity.toFixed(2)}`);
//                 }
//                 break;
//             }
//         }
        
//         // Keep track of next viseme time for smooth transitions
//         if (currentTime < cue.start && (!nextVisemeTime || cue.start < nextVisemeTime)) {
//             nextVisemeTime = cue.start;
//         }
//     }

//     // If no viseme is active but we're approaching the next one, prepare
//     if (!appliedViseme && nextVisemeTime) {
//         const timeToNext = nextVisemeTime - currentTime;
//         if (timeToNext < 0.1) {
//             this.setViseme('sil', 0.3);
//         } else {
//             this.resetViseme();
//         }
//     }

//     // If nothing applies, reset to neutral
//     if (!appliedViseme && !nextVisemeTime) {
//         this.resetViseme();
//     }
// },

// setViseme(visemeKey, intensity = 1.0) {
//     if (!this.morphTargets || !VISEMES[visemeKey]) return;

//     // Always maintain some minimal mouth movement for realism
//     const baseIntensity = 0.1;
//     const finalIntensity = baseIntensity + (intensity * (1 - baseIntensity));

//     // Apply the viseme with the calculated intensity
//     const morphTarget = VISEMES[visemeKey];
//     this.setMorphTarget(morphTarget, finalIntensity, 0.3);
    
//     // Always add a bit of mouth opening for more natural look
//     this.setMorphTarget('mouthOpen', finalIntensity * 0.4, 0.3);
    
//     this.visemeState = visemeKey;
//     this.currentIntensity = finalIntensity;
// },

// handleLipsync(lipsyncData, audio) {
//     if (!this.data.enableLipSync || !lipsyncData || !lipsyncData.mouthCues) {
//         console.warn("Invalid lipsync data or lip sync disabled");
//         return;
//     }

//     // Pre-process lipsync data to ensure continuous coverage
//     this.lipsyncQueue = [];
//     let lastEnd = 0;

//     lipsyncData.mouthCues.forEach((cue, index) => {
//         const start = parseFloat(cue.start);
//         const end = parseFloat(cue.end);

//         // Fill any gaps with neutral viseme
//         if (start > lastEnd + 0.02) {
//             this.lipsyncQueue.push({
//                 start: lastEnd,
//                 end: start,
//                 value: 'sil',
//                 duration: start - lastEnd
//             });
//         }

//         this.lipsyncQueue.push({
//             start,
//             end,
//             value: cue.value,
//             duration: end - start
//         });

//         lastEnd = end;
//     });

//     // Make sure we cover the entire audio duration
//     if (audio && audio.duration && lastEnd < audio.duration) {
//         this.lipsyncQueue.push({
//             start: lastEnd,
//             end: audio.duration,
//             value: 'sil',
//             duration: audio.duration - lastEnd
//         });
//     }

//     this.currentAudio = audio;
//     this.lastVisemeTime = 0;

//     if (this.data.debug) {
//         console.log("Processed lipsync data:", {
//             totalCues: this.lipsyncQueue.length,
//             audioDuration: audio ? audio.duration : 'unknown',
//             coverage: this.lipsyncQueue.reduce((acc, cue) => acc + cue.duration, 0)
//         });
//     }
    
//     // Make sure we're using the right expression during speech
//     if (this.data.facialExpression) {
//         this.setExpression(this.data.facialExpression);
//     }
// },

// setBlinkState(isBlinking) {
//     this.blinkState = isBlinking;
    
//     // Use a faster transition for blinking to make it look more natural
//     const blinkSpeed = 0.5;
    
//     // Apply symmetric blink to both eyes
//     this.setMorphTarget('eyeBlinkLeft', isBlinking ? 1 : 0, blinkSpeed);
//     this.setMorphTarget('eyeBlinkRight', isBlinking ? 1 : 0, blinkSpeed);
// },

// resetViseme() {
//     Object.values(VISEMES).forEach(viseme => {
//         this.setMorphTarget(viseme, 0, 0.15);
//     });
//     this.setMorphTarget('mouthOpen', 0, 0.15);
//     this.visemeState = null;
// },

// resetAllMorphTargets() {
//     if (!this.morphTargets || Object.keys(this.morphTargets).length === 0) return;
    
//     // Use a lower speed for smoother transitions
//     this.activeMorphs.forEach(target => {
//         this.setMorphTarget(target, 0, 0.5);
//     });
//     this.activeMorphs.clear();
// },

// resetLipSync() {
//     this.lipsyncQueue = [];
//     this.currentAudio = null;
//     this.visemeState = null;
//     this.lastVisemeTime = 0;
//     this.resetViseme();
    
//     // Return to default expression
//     this.setExpression(this.data.defaultExpression);
// },

// setExpression(expressionName) {
//     if (!this.morphTargets || Object.keys(this.morphTargets).length === 0) return;

//     // Get the requested expression or default to neutral
//     const expression = FACIAL_EXPRESSIONS[expressionName] || FACIAL_EXPRESSIONS.default;
    
//     // If changing expressions, reset all morph targets from the previous expression
//     if (this.currentExpression !== expressionName) {
//         const prevExpression = FACIAL_EXPRESSIONS[this.currentExpression] || {};
        
//         // Reset previous expression morph targets
//         Object.keys(prevExpression).forEach(target => {
//             // Only reset if the new expression doesn't use this target
//             if (expression[target] === undefined) {
//                 this.setMorphTarget(target, 0, 0.3);
//             }
//         });
//     }

//     // Apply new expression
//     Object.entries(expression).forEach(([target, value]) => {
//         // Don't override blink state with expression
//         if (target !== 'eyeBlinkLeft' && target !== 'eyeBlinkRight') {
//             this.setMorphTarget(target, value, 0.3);
//         }
//     });

//     this.currentExpression = expressionName;
// },

// tick() {
//     // Update lip sync if active
//     if (this.currentAudio && this.lipsyncQueue.length) {
//         this.updateLipsync();
//     }
// },

// remove() {
//     if (this.blinkInterval) {
//         clearInterval(this.blinkInterval);
//     }
    
//     if (this.morphCheckInterval) {
//         clearInterval(this.morphCheckInterval);
//     }
    
//     this.resetAllMorphTargets();
//     this.resetLipSync();
//     delete window._dtalkFacialDebug;
// }
// });
//   // Export for use in other components
//   if (typeof AFRAME !== 'undefined') {
//       AFRAME.MORPH_TARGETS = MORPH_TARGETS;
//       AFRAME.FACIAL_EXPRESSIONS = FACIAL_EXPRESSIONS;
//       AFRAME.VISEMES = VISEMES;
//   }





AFRAME.registerComponent("dtalk-skeleton-debug", {
  init() {
    this.el.addEventListener("model-loaded", this.analyzeSkeleton.bind(this));
  },
  
  analyzeSkeleton(e) {
    const model = e.detail.model;
    console.log("Analyzing skeleton structure...");
    this.printHierarchy(model);
  },
  
  printHierarchy(node, level = 0) {
    const prefix = '  '.repeat(level);
    console.log(`${prefix}${node.name} [${node.type}]`);
    
    if (node.isBone) {
      console.log(`${prefix}└─ Bone Info:`);
      console.log(`${prefix}   Position:`, node.position.toArray());
      console.log(`${prefix}   Rotation:`, node.rotation.toArray());
    }
  
    if (node.children) {
      node.children.forEach(child => this.printHierarchy(child, level + 1));
    }
  }
  });

  AFRAME.registerComponent("dtalk-npc-ik-controller", {
  schema: {
    leftEye: { type: "string", default: "LeftEye" },
    rightEye: { type: "string", default: "RightEye" },
    head: { type: "string", default: "Head" },
    neck: { type: "string", default: "Neck" },
    leftHand: { type: "string", default: "LeftHand" },
    rightHand: { type: "string", default: "RightHand" },
    leftArm: { type: "string", default: "LeftArm" },
    rightArm: { type: "string", default: "RightArm" },
    leftFoot: { type: "string", default: "LeftFoot" },
    rightFoot: { type: "string", default: "RightFoot" },
    chest: { type: "string", default: "Spine" },
    rotationSpeed: { default: 8 },
    maxLerpAngle: { default: 90 * THREE.MathUtils.DEG2RAD },
    alwaysUpdate: { type: "boolean", default: false }
  },

  init() {
    this.skeletonRoot = null;
    this.bones = {};
    this.ikRoot = this.findIKRoot(this.el);
    this.avatar = this.el.object3D;
    this.skeletonLoaded = false;
    
    this.el.addEventListener("model-loaded", this.onModelLoaded.bind(this));
  },

  findIKRoot(entity) {
    while (entity && !(entity.components && entity.components["ik-root"])) {
      entity = entity.parentNode;
    }
    return entity && entity.components["ik-root"];
  },

  onModelLoaded(event) {
    if (!event.detail.model) {
      console.warn("[dtalk-npc-ik-controller] Model loaded event without model");
      return;
    }
    
    this.avatar = event.detail.model;
    this.skeletonLoaded = true;
    this.findSkeletonAndBones();
  },

  findSkeletonAndBones() {
    if (!this.avatar) return;
    this.bones = {};
    
    const rootNames = ["Armature", "Root", "Hips", "AvatarRoot", "Skeleton"];
    
    this.avatar.traverse(node => {
      if (node.isBone || node.type === "Bone") {
        this.bones[node.name] = node;
      }
      if (!this.skeletonRoot && rootNames.includes(node.name)) {
        this.skeletonRoot = node;
      }
    });
    
    if (!this.skeletonRoot && Object.keys(this.bones).length > 0) {
      for (const name of ["Hips", "Root", "Pelvis", "mixamorig:Hips", "hip", "SpineBase"]) {
        if (this.bones[name]) {
          this.skeletonRoot = this.bones[name];
          break;
        }
      }
    }
    
    if (!this.skeletonRoot) {
      this.skeletonRoot = this.avatar;
    }
    
    console.log("[dtalk-npc-ik-controller] Skeleton root found:", this.skeletonRoot.name);
  },

  tick(time, dt) {
    if (!this.ikRoot || !this.skeletonLoaded) {
      return;
    }
    
    const root = this.ikRoot.el.object3D;
    root.updateMatrices();
    
    const { camera } = this.ikRoot;
    camera.object3D.updateMatrix();
    
    this.updateIK(dt);
  },
  
  updateIK(dt) {
    if (!this.skeletonRoot || !this.avatar) return;
    
    const { rotationSpeed, maxLerpAngle } = this.data;
    const cameraForward = new THREE.Matrix4().multiplyMatrices(this.ikRoot.camera.object3D.matrix, new THREE.Matrix4().makeRotationY(Math.PI));
    
    const cameraYRotation = new THREE.Euler().setFromRotationMatrix(cameraForward, "YXZ");
    cameraYRotation.x = 0;
    cameraYRotation.z = 0;
    
    const cameraYQuaternion = new THREE.Quaternion().setFromEuler(cameraYRotation);
    
    this.avatar.quaternion.slerpQuaternions(
      this.avatar.quaternion,
      cameraYQuaternion,
      (rotationSpeed * dt) / 1000
    );
    
    this.avatar.matrixNeedsUpdate = true;
  }
});
  
  // Avatar DT Prof animations
  AFRAME.registerComponent("dtalk-hub-animation", {
    schema: {
      avatarSrc: { type: "string", default: "#dtalk-avatar-model" },
      animationSrc: { type: "string", default: "#dtalk-animations" },
      defaultAnimation: { type: "string", default: "Idle" },
      animation: { type: "string", default: "Idle" },
      debug: { type: "boolean", default: true },
      retargetAnimations: { type: "boolean", default: true },
      fixAPose: { type: "boolean", default: true }
    },
    
    init() {
      this.mixer = null;
      this.currentAction = null;
      this.animations = null;
      this.avatar = null;
      this.skeletonRoot = null;
      this.bones = {};
      this.skinnedMeshes = [];
      this.initComplete = false;
      this.animationsLoaded = false;
      this.modelLoaded = false;
      this.retargetedAnimations = {};
      this.identityPose = null;
      this.retargeting = this.data.retargetAnimations;
      
      // Track which animation is currently playing
      this.currentAnimation = this.data.defaultAnimation;
      
      // Animation mapping for DTALK animations
      this.animationMap = {
        "Idle": ["Idle", "idle", "idle_1", "idle1", "static", "rest", "standing", "stand"],
        "TalkingOne": ["TalkingOne", "talking_one", "talking1", "talk_1", "talk1", "speak", "speaking"],
        "TalkingTwo": ["TalkingTwo", "talking_two", "talking2", "talk_2", "talk2", "chat"], 
        "TalkingThree": ["TalkingThree", "talking_three", "talking3", "talk_3", "talk3", "conversation"],
        "SadIdle": ["SadIdle", "sad_idle","sadIdle","sad", "sad1", "unhappy"],
        "HappyIdle": ["HappyIdle", "happy_idle", "happyIdle","Happyidle","happy", "happy1", "joyful", "cheerful"],
        "Defeated": ["Defeated", "defeated", "lose", "lost", "failure", "disappointed"],
        "Angry": ["Angry", "angry", "mad", "upset", "furious", "annoyed"],
        "Surprised": ["Surprised", "surprised", "shock", "shocked", "amazed", "astonished"],
        "DismissingGesture": ["DismissingGesture", "dismissing", "dismiss", "wave_off", "hand_gesture"],
        "ThoughtfulHeadShake": ["ThoughtfulHeadShake", "thoughtful", "headshake", "thinking", "pondering", "consider"]
      };
      
      // Listen for model loaded event
      this.el.addEventListener("model-loaded", this.onAvatarLoaded.bind(this));
      
      // Load animations
      this.loadAnimations();
      
      // Setup loading check interval
      this.loadingCheckInterval = setInterval(() => {
        if (!this.initComplete && this.modelLoaded && this.animationsLoaded) {
          this.setupAnimation();
        }
      }, 1000);
      
      // Debug global access
      window._dtalkAnimDebug = {
        component: this,
        getAnimations: () => this.animations ? this.animations.map(a => a.name) : [],
        playAnimation: (name) => this.playAnimation(name),
        bones: this.bones,
        forceRetarget: () => {
          this.retargetedAnimations = {};
          this.retargeting = true;
          return this.playAnimation(this.currentAnimation);
        },
        forceSetup: () => this.setupAnimation(true)
      };
      
      if (this.data.debug) {
        console.log("[dtalk-hub-animation] Initialized", {
          avatarSrc: this.data.avatarSrc,
          animationSrc: this.data.animationSrc
        });
      }
    },
    
    loadAnimations() {
      // Store original animation sources for later reference
      const animSources = this.data.animationSrc.split(',').map(src => src.trim());
      
      if (this.data.debug) {
          console.log(`[dtalk-hub-animation] Loading animations from sources:`, animSources);
      }
      
      // Load each animation source
      Promise.all(animSources.map(animSrc => {
          return new Promise((resolve) => {
              const animElement = document.querySelector(animSrc);
              if (animElement && animElement.object3D && animElement.object3D.animations) {
                  resolve(animElement.object3D.animations);
              } else {
                  // Create entity to load animation
                  const entity = document.createElement('a-entity');
                  entity.setAttribute('gltf-model-plus', {
                      src: animSrc,
                      inflate: true
                  });
                  entity.setAttribute('visible', false);
                  
                  entity.addEventListener('model-loaded', (event) => {
                      if (event.detail && event.detail.model && event.detail.model.animations) {
                          resolve(event.detail.model.animations);
                      } else {
                          resolve([]);
                      }
                  });
                  
                  this.el.sceneEl.appendChild(entity);
              }
          });
      })).then(animationArrays => {
          // Combine all animations
          this.animations = [].concat(...animationArrays);
          
          if (this.data.debug) {
              console.log(`[dtalk-hub-animation] Loaded ${this.animations.length} animations:`, 
                  this.animations.map(a => a.name).join(", "));
          }
          
          this.animationsLoaded = true;
          
          if (this.modelLoaded) {
              this.setupAnimation();
          }
      });
  },

    switchAnimationSource(newSrc) {
      if (this.data.animationSrc === newSrc) return; // Already using this source
      
      if (this.data.debug) {
        console.log(`[dtalk-hub-animation] Switching animation source to: ${newSrc}`);
      }
      
      // Clean up old animation entity if it exists
      if (this.animationsEntity && this.animationsEntity.parentNode) {
        this.animationsEntity.parentNode.removeChild(this.animationsEntity);
      }
      
      // Update the animation source
      this.el.setAttribute('dtalk-hub-animation', 'animationSrc', newSrc);
      
      // Reset animation loading state
      this.animations = null;
      this.animationsLoaded = false;
      
      // Load the new animations
      this.loadAnimations();
      
      // Set up a check for when animations are loaded
      const checkAnimsLoaded = () => {
        if (this.animationsLoaded) {
          // Animations loaded, try to play the desired animation
          const animToPlay = this.currentAnimation || this.data.defaultAnimation;
          
          if (this.data.debug) {
            console.log(`[dtalk-hub-animation] New animations loaded, playing: ${animToPlay}`);
          }
          
          this.playAnimation(animToPlay);
        } else {
          // Check again in a bit
          setTimeout(checkAnimsLoaded, 100);
        }
      };
      
      // Start checking
      checkAnimsLoaded();
    },
    
    onAnimationsLoaded(event) {
      // Get animations either from the event or from the entity
      if (event && event.detail && event.detail.model && event.detail.model.animations) {
        this.animations = event.detail.model.animations;
      } else if (this.animationsEntity && this.animationsEntity.object3D && 
                 this.animationsEntity.object3D.animations) {
        this.animations = this.animationsEntity.object3D.animations;
      }
      
      if (this.animations && this.animations.length > 0) {
        if (this.data.debug) {
          console.log("[dtalk-hub-animation] Animations loaded:", 
            this.animations.map(a => a.name).join(", "));
        }
        
        this.animationsLoaded = true;
        
        // Attempt setup if model is also loaded
        if (this.modelLoaded) {
          this.setupAnimation();
        }
      } else {
        console.warn("[dtalk-hub-animation] No animations found");
      }
    },
    
    onAvatarLoaded(event) {
      if (!event.detail.model) {
        console.warn("[dtalk-hub-animation] Model loaded event without model");
        return;
      }
      
      this.avatar = event.detail.model;
      this.modelLoaded = true;
      
      if (this.data.debug) {
        console.log("[dtalk-hub-animation] Avatar loaded:", this.avatar);
      }
      
      // Find the skeleton root and bones for animation
      this.findSkeletonAndBones();
      
      // Save the identity pose if requested
      if (this.data.fixAPose) {
        this.saveIdentityPose();
      }
      
      // Try to setup animation if we have both avatar and animations
      if (this.animationsLoaded) {
        this.setupAnimation();
      }
    },
    
    findSkeletonAndBones() {
      if (!this.avatar) return;
      
      // Reset collections
      this.bones = {};
      this.skinnedMeshes = [];
      
      // Look for common skeleton root names
      const rootNames = ['Armature', 'Root', 'Hips', 'AvatarRoot', 'Skeleton'];
      
      this.avatar.traverse(node => {
        // Store any skinned mesh
        if (node.isSkinnedMesh) {
          this.skinnedMeshes.push(node);
          
          // Extract bones from the skeleton
          if (node.skeleton && node.skeleton.bones) {
            node.skeleton.bones.forEach(bone => {
              this.bones[bone.name] = bone;
            });
          }
        }
        
        // Store bones directly
        if (node.isBone || node.type === 'Bone') {
          this.bones[node.name] = node;
        }
        
        // Check for known root names
        if (!this.skeletonRoot && rootNames.includes(node.name)) {
          this.skeletonRoot = node;
          if (this.data.debug) {
            console.log(`[dtalk-hub-animation] Found skeleton root by name: ${node.name}`);
          }
        }
      });
      
      // If no skeleton root found yet, try to find it from bones
      if (!this.skeletonRoot && Object.keys(this.bones).length > 0) {
        // Look for common root bone names
        for (const name of ['Hips', 'Root', 'Pelvis', 'mixamorig:Hips', 'hip', 'SpineBase']) {
          if (this.bones[name]) {
            this.skeletonRoot = this.bones[name];
            if (this.data.debug) {
              console.log(`[dtalk-hub-animation] Found skeleton root by bone name: ${name}`);
            }
            break;
          }
        }
        
        // If still no root found, try to find the topmost bone
        if (!this.skeletonRoot) {
          for (const bone of Object.values(this.bones)) {
            // Find a bone that has no bone parent or its parent is the avatar
            if (!bone.parent || !this.bones[bone.parent.name]) {
              this.skeletonRoot = bone;
              if (this.data.debug) {
                console.log(`[dtalk-hub-animation] Found skeleton root as topmost bone: ${bone.name}`);
              }
              break;
            }
          }
        }
      }
      
      // If no skeleton root found, use the avatar itself
      if (!this.skeletonRoot) {
        this.skeletonRoot = this.avatar;
        if (this.data.debug) {
          console.log(`[dtalk-hub-animation] Using avatar as skeleton root`);
        }
      }
      
      if (this.data.debug) {
        console.log(`[dtalk-hub-animation] Found ${Object.keys(this.bones).length} bones and ${this.skinnedMeshes.length} skinned meshes`);
      }
    },
    
    saveIdentityPose() {
      if (!this.bones || Object.keys(this.bones).length === 0) return;
      
      this.identityPose = {};
      
      // Save the current rotation of each bone
      Object.entries(this.bones).forEach(([name, bone]) => {
        if (bone.quaternion) {
          this.identityPose[name] = {
            quaternion: bone.quaternion.clone(),
            position: bone.position.clone()
          };
        }
      });
      
      if (this.data.debug) {
        console.log(`[dtalk-hub-animation] Saved identity pose for ${Object.keys(this.identityPose).length} bones`);
      }
    },
    
    setupAnimation(forceSetup = false) {
      // We need both the avatar and animations to proceed
      if (!this.avatar || !this.animations || this.animations.length === 0) {
        return;
      }
      
      // Skip if already initialized unless forced
      if (this.initComplete && !forceSetup) {
        return;
      }
      
      if (!this.skeletonRoot) {
        this.findSkeletonAndBones();
      }
      
      // Create animation mixer using the skeleton root
      try {
        if (this.mixer) {
          // Stop any existing actions
          this.mixer.stopAllAction();
        }
        
        this.mixer = new THREE.AnimationMixer(this.skeletonRoot);
        
        if (this.data.debug) {
          console.log(`[dtalk-hub-animation] Created animation mixer for: ${this.skeletonRoot.name || 'unnamed'}`);
        }
        
        // Clear any retargeted animations cache when recreating the mixer
        this.retargetedAnimations = {};
        
        // Play default animation immediately
        setTimeout(() => {
          this.playAnimation(this.data.defaultAnimation);
        }, 100);
        
        this.initComplete = true;
        
        // Clear the loading check interval
        if (this.loadingCheckInterval) {
          clearInterval(this.loadingCheckInterval);
          this.loadingCheckInterval = null;
        }
      } catch (error) {
        console.error("[dtalk-hub-animation] Error setting up animation:", error);
      }
    },
    
    update(oldData) {
      // React to animation changes properly
      if (oldData.animation !== this.data.animation && this.data.animation) {
        if (this.data.debug) {
          console.log(`[dtalk-hub-animation] Animation change request: ${oldData.animation} → ${this.data.animation}`);
        }
        
        // Play the new animation without forcing Idle
        this.playAnimation(this.data.animation);
      }
    },
    
    findAnimation(animName) {
      if (!this.animations || !animName) return null;
      
      // Get all possible variations/aliases for this animation name
      const variations = this.animationMap[animName] || [animName];
      
      if (this.data.debug) {
        console.log(`[dtalk-hub-animation] Looking for animation: ${animName}, variations:`, variations);
      }
      
      // Try exact match first
      let found = this.animations.find(anim => 
        variations.some(variation => 
          anim.name.toLowerCase() === variation.toLowerCase()
        )
      );
      
      // Then try partial match
      if (!found) {
        found = this.animations.find(anim => 
          variations.some(variation => 
            anim.name.toLowerCase().includes(variation.toLowerCase())
          )
        );
      }
      
      // Log the result for debugging
      if (this.data.debug) {
        if (found) {
          console.log(`[dtalk-hub-animation] Found animation: ${found.name}`);
        } else {
          console.log(`[dtalk-hub-animation] No matching animation found for: ${animName}`);
        }
      }
      
      // If not found, check if we need to switch animation sources
      if (!found) {
        const animType = animName.toLowerCase();
        let newSrc = null;
        
        // Map animation types to their source assets
        if (animType.includes('idle')) {
          newSrc = '#dtalk-idle-anim';
        } else if (animType === 'talkingone') {
          newSrc = '#dtalk-talking_one-anim';
        } else if (animType === 'talkingtwo') {
          newSrc = '#dtalk-talking_two-anim';
        } else if (animType === 'talkingthree') {
          newSrc = '#dtalk-talking_three-anim';
        } else if (animType.includes('talk') || animType.includes('speak')) {
          // Try to match the specific talking animation if possible
          if (animType.includes('one') || animType.includes('1')) {
            newSrc = '#dtalk-talking_one-anim';
          } else if (animType.includes('two') || animType.includes('2')) {
            newSrc = '#dtalk-talking_two-anim';
          } else if (animType.includes('three') || animType.includes('3')) {
            newSrc = '#dtalk-talking_three-anim';
          } else {
            // Default to talking_one if no specific number
            newSrc = '#dtalk-talking_one-anim';
          }
        } else if (animType.includes('surprised')) {
          newSrc = '#dtalk-surprised-anim';
        } else if (animType.includes('sad')) {
          newSrc = '#dtalk-sad_idle-anim';
        } else if (animType.includes('happy')) {
          newSrc = '#dtalk-happy_idle-anim';
        } else if (animType.includes('angry')) {
          newSrc = '#dtalk-angry-anim';
        } else if (animType.includes('dismissing')) {
          newSrc = '#dtalk-dismissing_gesture-anim';
        } else if (animType.includes('thoughtful') || animType.includes('headshake')) {
          newSrc = '#dtalk-thoughtful_head_shake-anim';
        } else if (animType.includes('defeated')) {
          newSrc = '#dtalk-defeated-anim';
        }
        
        // If we found a matching source and it's different, switch to it
        if (newSrc && newSrc !== this.data.animationSrc) {
          if (this.data.debug) {
            console.log(`[dtalk-hub-animation] Animation "${animName}" not found in current source, switching to ${newSrc}`);
          }
          
          // Switch animation source and return null to signal we're in the middle of switching
          this.switchAnimationSource(newSrc);
          return null;
        }
      }
      
      // If all else fails, use the first animation
      if (!found && this.animations.length > 0) {
        if (this.data.debug) {
          console.warn(`[dtalk-hub-animation] Animation "${animName}" not found, using first available animation`);
        }
        found = this.animations[0];
      }
      
      return found;
    },
    
    
    retargetAnimation(animation) {
      // If retargeting is disabled or we don't have enough bones, skip retargeting
      if (!this.retargeting || !animation || !animation.tracks || 
          Object.keys(this.bones).length === 0) {
        return animation;
      }
      
      // Check if we already retargeted this animation
      if (this.retargetedAnimations[animation.name]) {
        return this.retargetedAnimations[animation.name];
      }
      
      if (this.data.debug) {
        console.log(`[dtalk-hub-animation] Retargeting animation: ${animation.name}`);
      }
      
      // Clone the animation to avoid modifying the original
      const retargeted = animation.clone();
      
      // Track which bones are found in our model
      const foundBoneNames = new Set();
      const unmappedBoneNames = new Set();
      
      // Create a mapping of animation track bone names to model bone names
      const boneMap = {};
      
      // Get all animation bone names
      const animBoneNames = new Set();
      retargeted.tracks.forEach(track => {
        const parts = track.name.split('.');
        const boneName = parts[0];
        animBoneNames.add(boneName);
      });
      
      // Get all model bone names as array for easier manipulation
      const modelBoneNames = Object.keys(this.bones);
      
      if (this.data.debug) {
        console.log(`[dtalk-hub-animation] Animation has ${animBoneNames.size} unique bones`);
        console.log(`[dtalk-hub-animation] Model has ${modelBoneNames.length} bones`);
      }
      
      // PHASE 1: Try direct and case-insensitive matches
      animBoneNames.forEach(animBone => {
        // Try direct match
        if (this.bones[animBone]) {
          boneMap[animBone] = animBone;
          foundBoneNames.add(animBone);
          return;
        }
        
        // Try case-insensitive match
        const lowerAnimBone = animBone.toLowerCase();
        for (const modelBone of modelBoneNames) {
          if (modelBone.toLowerCase() === lowerAnimBone) {
            boneMap[animBone] = modelBone;
            foundBoneNames.add(modelBone);
            return;
          }
        }
      });
      
      // PHASE 2: Try to strip common prefixes/suffixes and match
      const stripPrefixes = (name) => {
        return name.replace(/^(mixamorig:|mixamo:|char:|character:|rig:|armature:|avatar:|RPM_|Wolf3D_)/i, '');
      };
      
      animBoneNames.forEach(animBone => {
        if (boneMap[animBone]) return; // Skip if already mapped
        
        const cleanAnimBone = stripPrefixes(animBone).toLowerCase();
        
        for (const modelBone of modelBoneNames) {
          const cleanModelBone = stripPrefixes(modelBone).toLowerCase();
          
          if (cleanModelBone === cleanAnimBone || 
              modelBone.toLowerCase().endsWith(cleanAnimBone) || 
              cleanAnimBone.endsWith(cleanModelBone)) {
            boneMap[animBone] = modelBone;
            foundBoneNames.add(modelBone);
            return;
          }
        }
      });
      
      const IMPORTANT_BONES = {
        'hips': ['hip', 'pelvis', 'root', 'spine01', 'spine0', 'spine', 'waist'],
        'spine': ['spine', 'chest', 'torso', 'back'],
        'head': ['head', 'skull', 'face'],
        'neck': ['neck'],
        'leftarm': ['arm.l', 'armL', 'leftarm', 'left_arm', 'l_arm', 'l.arm', 'larm', 'arm_l', 'arm_left'],
        'rightarm': ['arm.r', 'armR', 'rightarm', 'right_arm', 'r_arm', 'r.arm', 'rarm', 'arm_r', 'arm_right'],
        'leftforearm': ['lowerarm.l', 'forearm.l', 'forearmL', 'leftforearm', 'left_forearm', 'l_forearm'],
        'rightforearm': ['lowerarm.r', 'forearm.r', 'forearmR', 'rightforearm', 'right_forearm', 'r_forearm'],
        'lefthand': ['hand.l', 'handL', 'lefthand', 'left_hand', 'l_hand', 'l.hand', 'lhand', 'hand_l'],
        'righthand': ['hand.r', 'handR', 'righthand', 'right_hand', 'r_hand', 'r.hand', 'rhand', 'hand_r'],
        'leftupleg': ['thigh.l', 'upleg.l', 'thighL', 'uplegL', 'leftupleg', 'left_upleg', 'l_upleg'],
        'rightupleg': ['thigh.r', 'upleg.r', 'thighR', 'uplegR', 'rightupleg', 'right_upleg', 'r_upleg'],
        'leftleg': ['shin.l', 'leg.l', 'legL', 'leftleg', 'left_leg', 'l_leg', 'l.leg', 'lleg', 'leg_l'],
        'rightleg': ['shin.r', 'leg.r', 'legR', 'rightleg', 'right_leg', 'r_leg', 'r.leg', 'rleg', 'leg_r'],
        'leftfoot': ['foot.l', 'footL', 'leftfoot', 'left_foot', 'l_foot', 'l.foot', 'lfoot', 'foot_l'],
        'rightfoot': ['foot.r', 'footR', 'rightfoot', 'right_foot', 'r_foot', 'r.foot', 'rfoot', 'foot_r']
      };
      
      // Build a reverse mapping for lookup
      const reverseMap = {};
      Object.entries(IMPORTANT_BONES).forEach(([key, variants]) => {
        variants.forEach(variant => {
          reverseMap[variant.toLowerCase()] = key;
        });
      });
      
      // Map remaining animation bones to model bones based on common names
      animBoneNames.forEach(animBone => {
        if (boneMap[animBone]) return; // Skip if already mapped
        
        // Get normalized form
        const cleanAnimBone = stripPrefixes(animBone).toLowerCase();
        let category = null;
        
        // Try to find which category this bone belongs to
        for (const [variant, cat] of Object.entries(reverseMap)) {
          if (cleanAnimBone.includes(variant) || variant.includes(cleanAnimBone)) {
            category = cat;
            break;
          }
        }
        
        if (category) {
          // Find model bones in the same category
          for (const modelBone of modelBoneNames) {
            const cleanModelBone = stripPrefixes(modelBone).toLowerCase();
            
            for (const variant of IMPORTANT_BONES[category]) {
              if (cleanModelBone.includes(variant.toLowerCase()) || 
                  variant.toLowerCase().includes(cleanModelBone)) {
                boneMap[animBone] = modelBone;
                foundBoneNames.add(modelBone);
                return;
              }
            }
          }
        }
      });
      
      // PHASE 4: Last resort - try to map bones by level in hierarchy
      // This creates a mapping based on similar position in skeleton hierarchy
      if (foundBoneNames.size < animBoneNames.size * 0.5) { // If less than 50% mapped
        if (this.data.debug) {
          console.log("[dtalk-hub-animation] Using hierarchy-based mapping as fallback");
        }
        
        // Get unmapped animation bones
        const unmappedAnimBones = Array.from(animBoneNames).filter(bone => !boneMap[bone]);
        
        // Get unused model bones
        const unusedModelBones = modelBoneNames.filter(bone => !Array.from(foundBoneNames).includes(bone));
        
        // Simple mapping by name similarity
        unmappedAnimBones.forEach((animBone, index) => {
          if (index < unusedModelBones.length) {
            boneMap[animBone] = unusedModelBones[index];
            foundBoneNames.add(unusedModelBones[index]);
          }
        });
      }
      
      // Count unmapped bones
      animBoneNames.forEach(bone => {
        if (!boneMap[bone]) {
          unmappedBoneNames.add(bone);
        }
      });
      
      if (this.data.debug) {
        console.log(`[dtalk-hub-animation] Bone mapping:`, {
          found: foundBoneNames.size,
          unmapped: unmappedBoneNames.size,
          totalTracks: retargeted.tracks.length
        });
        
        if (unmappedBoneNames.size > 0) {
          console.log("Unmapped bones:", Array.from(unmappedBoneNames).slice(0, 10));
        }
        
        if (foundBoneNames.size > 0) {
          console.log("Sample mappings:", 
            Object.entries(boneMap).slice(0, 5).map(([k,v]) => `${k} → ${v}`));
        }
      }
      
      // Now retarget the animation tracks using our bone mapping
      retargeted.tracks = retargeted.tracks.map(track => {
        const trackClone = track.clone();
        const parts = track.name.split('.');
        const boneName = parts[0];
        const property = parts.slice(1).join('.');
        
        // If this bone is mapped, update the track name
        if (boneMap[boneName]) {
          trackClone.name = `${boneMap[boneName]}.${property}`;
        }
        
        return trackClone;
      });
      
      // Cache the retargeted animation
      this.retargetedAnimations[animation.name] = retargeted;
      
      return retargeted;
    },
    
    playAnimation(animName) {
      if (!this.mixer || !this.animations) {
        if (this.data.debug) {
          console.warn("[dtalk-hub-animation] Cannot play animation - mixer or animations not ready");
        }
        
        // Store the animation name so we can play it once animations are loaded
        this.currentAnimation = animName;
        return false;
      }
      
      // Store which animation we're trying to play
      this.currentAnimation = animName;
      
      // Update networked-avatar component to sync animation state
      const networkedAvatar = this.el.closest('[networked-avatar]');
      if (networkedAvatar) {
        networkedAvatar.setAttribute('networked-avatar', { 
          avatar_pose: animName 
        });
      }
      
      // Find the animation by name
      const anim = this.findAnimation(animName);
      
      if (!anim) {
        if (this.data.debug) {
          console.warn(`[dtalk-hub-animation] Animation not found: ${animName}`);
        }
        
        // Important: Don't fade out current animation if we're switching sources
        // This prevents A-pose during source switches
        if (!this.animationsLoaded) {
          return false;
        }
        
        // Maintain the current animation instead of reverting to A-pose
        if (this.currentAction) {
          return false;
        }
        
        // If we have an identity pose saved, revert to it instead of A-pose
        if (this.identityPose) {
          this.applyIdentityPose();
        }
        
        return false;
      }
      
      try {
        // Retarget the animation if needed
        const retargetedAnim = this.retargetAnimation(anim);
        
        // If we already have a current action, fade it out
        if (this.currentAction) {
          const prevAction = this.currentAction;
          prevAction.fadeOut(0.5);
        }
        
        // Create the new action
        const action = this.mixer.clipAction(retargetedAnim);
        
        // Configure the action
        action.reset();
        action.setEffectiveTimeScale(1);
        action.setEffectiveWeight(1);
        action.setLoop(THREE.LoopRepeat, Infinity);
        action.clampWhenFinished = false;
        action.enabled = true;
        action.play();
        
        // Crossfade with previous action if it exists
        if (this.currentAction) {
          action.crossFadeFrom(this.currentAction, 0.5, true);
        }
        
        this.currentAction = action;
        
        if (this.data.debug) {
          console.log(`[dtalk-hub-animation] Started animation: ${anim.name}`);
        }
        
        return true;
      } catch (error) {
        console.error(`[dtalk-hub-animation] Error playing animation:`, error);
        return false;
      }
    },
    
    tick(time, deltaTime) {
      // If not initialized, don't do anything
      if (!this.initComplete) return;
      
      // Update the animation mixer
      if (this.mixer) {
        // Convert from milliseconds to seconds, capping at a maximum delta
        const dt = Math.min(deltaTime / 1000, 0.05);
        this.mixer.update(dt);
      }
    },
    
    remove() {
      // Clean up
      if (this.mixer) {
        this.mixer.stopAllAction();
      }
      
      if (this.loadingCheckInterval) {
        clearInterval(this.loadingCheckInterval);
      }
      
      if (this.animationsEntity && this.animationsEntity.parentNode) {
        this.animationsEntity.parentNode.removeChild(this.animationsEntity);
      }
      
      delete window._dtalkAnimDebug;
    }
  });

  // Facial expression mappings from dtalk
  const FACIAL_EXPRESSIONS = {
    default: {},
    smile: {
        browInnerUp: 0.17,
        eyeSquintLeft: 0.4,
        eyeSquintRight: 0.44,
        noseSneerLeft: 0.1700000727403593,
        noseSneerRight: 0.14000002836874015,
        mouthPressLeft: 0.61,
        mouthPressRight: 0.41000000000000003,
    },
    funnyFace: {
        jawLeft: 0.63,
        mouthPucker: 0.53,
        noseSneerLeft: 1,
        noseSneerRight: 0.39,
        mouthLeft: 1,
        eyeLookUpLeft: 1,
        eyeLookUpRight: 1,
        cheekPuff: 0.9999924982764238,
        mouthDimpleLeft: 0.414743888682652,
        mouthRollLower: 0.32,
        mouthSmileLeft: 0.35499733688813034,
        mouthSmileRight: 0.35499733688813034,
    },
    sad: {
        mouthFrownLeft: 1,
        mouthFrownRight: 1,
        mouthShrugLower: 0.78341,
        browInnerUp: 0.452,
        eyeSquintLeft: 0.72,
        eyeSquintRight: 0.75,
        eyeLookDownLeft: 0.5,
        eyeLookDownRight: 0.5,
        jawForward: 1,
    },
    surprised: {
        eyeWideLeft: 0.5,
        eyeWideRight: 0.5,
        jawOpen: 0,
        mouthFunnel: 0.2,
        browInnerUp: 1,
    },
    angry: {
        browDownLeft: 1,
        browDownRight: 1,
        eyeSquintLeft: 1,
        eyeSquintRight: 1,
        jawForward: 1,
        jawLeft: 1,
        mouthShrugLower: 1,
        noseSneerLeft: 1,
        noseSneerRight: 0.42,
        eyeLookDownLeft: 0.16,
        eyeLookDownRight: 0.16,
        cheekSquintLeft: 1,
        cheekSquintRight: 1,
        mouthClose: 0.23,
        mouthFunnel: 0.63,
        mouthDimpleRight: 1,
    }
  };
  
  // Viseme mappings for lip sync
  const VISEMES = {
    sil: "viseme_sil",
    PP: "viseme_PP",
    FF: "viseme_FF",
    TH: "viseme_TH",
    DD: "viseme_DD",
    kk: "viseme_kk",
    CH: "viseme_CH",
    SS: "viseme_SS",
    nn: "viseme_nn",
    RR: "viseme_RR",
    aa: "viseme_aa",
    E: "viseme_E",
    I: "viseme_I",
    O: "viseme_O",
    U: "viseme_U"
  };
  // All supported morph targets
  const MORPH_TARGETS = [
    "mouthOpen",
    "viseme_sil",
    "viseme_PP",
    "viseme_FF",
    "viseme_TH",
    "viseme_DD",
    "viseme_kk",
    "viseme_CH",
    "viseme_SS",
    "viseme_nn",
    "viseme_RR",
    "viseme_aa",
    "viseme_E",
    "viseme_I",
    "viseme_O",
    "viseme_U",
    "mouthSmile",
    "browDownLeft",
    "browDownRight",
    "browInnerUp",
    "browOuterUpLeft",
    "browOuterUpRight",
    "eyeSquintLeft",
    "eyeSquintRight",
    "eyeWideLeft",
    "eyeWideRight",
    "jawForward",
    "jawLeft",
    "jawRight",
    "mouthFrownLeft",
    "mouthFrownRight",
    "mouthPucker",
    "mouthShrugLower",
    "mouthShrugUpper",
    "noseSneerLeft",
    "noseSneerRight",
    "mouthLowerDownLeft",
    "mouthLowerDownRight",
    "mouthLeft",
    "mouthRight",
    "eyeLookDownLeft",
    "eyeLookDownRight",
    "eyeLookUpLeft",
    "eyeLookUpRight",
    "eyeLookInLeft",
    "eyeLookInRight",
    "eyeLookOutLeft",
    "eyeLookOutRight",
    "cheekPuff",
    "cheekSquintLeft",
    "cheekSquintRight",
    "jawOpen",
    "mouthClose",
    "mouthFunnel",
    "mouthDimpleLeft",
    "mouthDimpleRight",
    "mouthStretchLeft",
    "mouthStretchRight",
    "mouthRollLower",
    "mouthRollUpper",
    "mouthPressLeft",
    "mouthPressRight",
    "mouthUpperUpLeft",
    "mouthUpperUpRight",
    "mouthSmileLeft",
    "mouthSmileRight",
    "tongueOut",
    "eyeBlinkLeft",
    "eyeBlinkRight"
  ];
  
  AFRAME.registerComponent("dtalk-facial", {
schema: {
    facialExpression: { type: "string", default: "default" },
    defaultExpression: { type: "string", default: "default" },
    enableBlink: { type: "boolean", default: true },
    blinkInterval: { type: "number", default: 5000 },
    blinkDuration: { type: "number", default: 200 },
    morphSpeed: { type: "number", default: 0.3 },
    enableLipSync: { type: "boolean", default: true },
    debug: { type: "boolean", default: false }
},

init() {
    this.morphTargets = {};
    this.currentExpression = this.data.defaultExpression;
    this.blinkState = false;
    this.visemeState = null;
    this.lipsyncQueue = [];
    this.currentAudio = null;
    this.lastVisemeTime = 0;
    this.lastBlinkTime = 0;
    this.activeMorphs = new Set();

    // Bind methods
    this.setMorphTarget = this.setMorphTarget.bind(this);
    this.setExpression = this.setExpression.bind(this);
    this.setViseme = this.setViseme.bind(this);
    this.handleLipsync = this.handleLipsync.bind(this);
    this.updateLipsync = this.updateLipsync.bind(this);
    this.resetLipSync = this.resetLipSync.bind(this);

    // Wait for model to load
    this.el.addEventListener('model-loaded', (evt) => {
        if (this.data.debug) console.log("Facial: Model loaded, setting up morphs");
        this.setupMorphTargets(evt.detail.model);
    });

    // Also perform periodic checks to find morph targets if model-loaded event is missed
    this.morphCheckInterval = setInterval(() => {
        if (Object.keys(this.morphTargets).length === 0 && this.el.object3D) {
            console.log("Facial: Checking for morph targets via interval");
            this.setupMorphTargets(this.el.object3D);
        } else if (Object.keys(this.morphTargets).length > 0) {
            clearInterval(this.morphCheckInterval);
        }
    }, 1000);

    if (this.data.enableBlink) {
        this.startBlinking();
    }
    
    // Debug helper
    window._dtalkFacialDebug = {
        component: this,
        getMorphTargets: () => this.morphTargets,
        setExpression: (expr) => this.setExpression(expr),
        blinkNow: () => this.setBlinkState(true)
    };
},

update(oldData) {
    // React to facial expression changes
    if (oldData.facialExpression !== this.data.facialExpression) {
        this.setExpression(this.data.facialExpression);
    }
},

setupMorphTargets(model) {
    this.morphTargets = {};
    let foundMorphs = false;
    
    model.traverse((node) => {
        if (node.morphTargetDictionary && node.morphTargetInfluences) {
            foundMorphs = true;
            this.morphTargets[node.uuid] = {
                node,
                dictionary: node.morphTargetDictionary,
                influences: node.morphTargetInfluences
            };

            if (this.data.debug) {
                console.log("Found morph targets on node:", {
                    name: node.name,
                    morphs: Object.keys(node.morphTargetDictionary)
                });
            }
        }
    });

    if (!foundMorphs) {
        if (this.data.debug) {
            console.warn("No morph targets found in the model");
        }
    } else {
        // Set initial expression
        this.setExpression(this.data.facialExpression || this.data.defaultExpression);
    }
},

startBlinking() {
    const scheduleNextBlink = () => {
        const randomDelay = Math.random() * 3000 + 2000; // 2-5 seconds
        setTimeout(() => {
            this.blink();
            scheduleNextBlink();
        }, randomDelay);
    };
    
    // Start the blinking cycle
    scheduleNextBlink();
},

blink() {
    if (!this.morphTargets || Object.keys(this.morphTargets).length === 0) return;
    
    const now = performance.now();
    if (now - this.lastBlinkTime < 1000) return; // Prevent rapid blinking
    
    this.setBlinkState(true);
    this.lastBlinkTime = now;
    
    setTimeout(() => {
        this.setBlinkState(false);
    }, this.data.blinkDuration);
},

updateVisemeForTime(currentTime, mouthCues) {
  if (!mouthCues || !mouthCues.length) return;
  
  // Find the viseme active at this time
  let currentViseme = null;
  let currentIntensity = 0;
  let exactMatch = false;
  
  for (let i = 0; i < mouthCues.length; i++) {
      const cue = mouthCues[i];
      const start = parseFloat(cue.start);
      const end = parseFloat(cue.end);
      
      // Check if current time is within this cue
      if (currentTime >= start && currentTime <= end) {
          // Calculate intensity (maximum at middle of viseme)
          const duration = end - start;
          const position = (currentTime - start) / duration;
          
          // Use bell curve for smoother transitions
          const intensity = Math.sin(position * Math.PI); 
          
          currentViseme = cue.value;
          currentIntensity = intensity;
          exactMatch = true;
          break;
      }
  }
  
  // If no exact match but we're close to the next viseme, prepare for it
  if (!exactMatch && mouthCues.length > 0) {
      // Find the closest upcoming viseme
      let nextVisemeIndex = -1;
      let minDiff = Infinity;
      
      for (let i = 0; i < mouthCues.length; i++) {
          const start = parseFloat(mouthCues[i].start);
          const diff = start - currentTime;
          
          if (diff > 0 && diff < minDiff) {
              minDiff = diff;
              nextVisemeIndex = i;
          }
      }
      
      // If we're about to transition to a new viseme, prepare by slightly opening the mouth
      if (nextVisemeIndex >= 0 && minDiff < 0.1) {
          currentViseme = 'X';  // Default closed mouth
          currentIntensity = 0.1 * (1 - (minDiff / 0.1)); // Gradual transition
      }
  }
  
  // Apply the viseme if found
  if (currentViseme) {
      this.applyHubsViseme(currentViseme, currentIntensity);
  } else {
      // Reset to neutral if no viseme active
      this.resetViseme();
  }
},


applyHubsViseme(visemeKey, intensity) {
  // Map viseme keys to common morph target patterns with Mozilla Hubs specific patterns
  const visemeMap = {
      'A': ['viseme_PP', 'viseme_A', 'PP', 'mouthPress', 'jawOpen0', 'Viseme.PP', 'Phoneme.PP', 'mouth_PP'],
      'B': ['viseme_kk', 'viseme_B', 'kk', 'mouthK', 'Viseme.kk', 'Phoneme.kk', 'mouth_K'],
      'C': ['viseme_I', 'viseme_C', 'I', 'mouthI', 'jawOpen50', 'Viseme.I', 'Phoneme.I', 'mouth_I'],
      'D': ['viseme_aa', 'viseme_D', 'aa', 'mouthA', 'jawOpen25', 'Viseme.aa', 'Phoneme.aa', 'mouth_AA'],
      'E': ['viseme_E', 'E', 'mouthE', 'jawOpen75', 'Viseme.E', 'Phoneme.E', 'mouth_E', 'Mouth_Open', 'JawOpen.35'],
      'F': ['viseme_U', 'viseme_F', 'U', 'mouthU', 'jawOpen100', 'Viseme.U', 'Phoneme.U', 'mouth_U', 'JawOpen.50'],
      'G': ['viseme_FF', 'viseme_G', 'FF', 'mouthF', 'Viseme.FF', 'Phoneme.FF', 'mouth_F', 'JawOpen.10'],
      'H': ['viseme_TH', 'viseme_H', 'TH', 'mouthTH', 'Viseme.TH', 'Phoneme.TH', 'mouth_TH', 'JawOpen.25'],
      'X': ['viseme_sil', 'viseme_X', 'sil', 'mouthClose', 'mouthRest', 'Viseme.sil', 'Phoneme.sil', 'mouth_close']
  };
  
  // Add key Mozilla Hubs morph targets that may have different names
  const jawOpenTargets = [
      'mouthOpen', 'JawOpen', 'jawOpen', 'MouthOpen', 'Mouth_Open', 'mouth_open',
      'JawOpen.25', 'JawOpen.50', 'JawOpen.75', 'JawOpen.100',
      'FacialExpression_Mouth_Open'
  ];
  
  // Get potential targets for this viseme
  const targets = visemeMap[visemeKey] || [`viseme_${visemeKey}`, visemeKey];
  
  // Track if we found and applied a target
  let applied = false;
  
  // Try specific viseme targets first
  for (const target of targets) {
      Object.values(this.morphTargets).forEach(({dictionary, influences}) => {
          const index = dictionary[target];
          if (typeof index !== 'undefined') {
              influences[index] = THREE.MathUtils.lerp(influences[index], intensity, 0.3);
              applied = true;
          }
      });
      
      // If we found a match, no need to try more targets
      if (applied) break;
  }
  
  // Apply jaw opening based on viseme intensity
  // This is the key part for Mozilla Hubs avatars
  let jawOpenValue = 0;
  
  // Map visemes to appropriate jaw opening amounts
  switch(visemeKey) {
      case 'A': jawOpenValue = intensity * 0.2; break;  // Slight opening
      case 'B': jawOpenValue = intensity * 0.3; break;
      case 'C': jawOpenValue = intensity * 0.5; break;  // Medium opening
      case 'D': jawOpenValue = intensity * 0.4; break;
      case 'E': jawOpenValue = intensity * 0.7; break;  // Wide opening
      case 'F': jawOpenValue = intensity * 0.6; break;
      case 'G': jawOpenValue = intensity * 0.3; break;
      case 'H': jawOpenValue = intensity * 0.4; break;
      case 'X': jawOpenValue = 0; break;               // Closed
      default:  jawOpenValue = intensity * 0.1;
  }
  
  // Apply to all possible jaw/mouth open targets
  for (const target of jawOpenTargets) {
      Object.values(this.morphTargets).forEach(({dictionary, influences}) => {
          const index = dictionary[target];
          if (typeof index !== 'undefined') {
              influences[index] = THREE.MathUtils.lerp(influences[index], jawOpenValue, 0.3);
              applied = true;
          }
      });
  }
  
  // Log only once per viseme application with audio time if available
  if (this.currentAudio) {
      console.log(`Applying viseme ${visemeKey} at time ${this.currentAudio.currentTime.toFixed(3)}, intensity: ${intensity.toFixed(2)}`);
  } else {
      console.log(`Viseme: ${visemeKey} at ${(Date.now() % 10000) / 1000}s (${intensity.toFixed(2)})`);
  }
  
  return applied;
},
setMorphTarget(targetName, value, speed = this.data.morphSpeed) {
    if (!this.morphTargets || Object.keys(this.morphTargets).length === 0) return;
    
    let appliedSuccessfully = false;

    Object.values(this.morphTargets).forEach(({ node, dictionary, influences }) => {
        const index = dictionary[targetName];
        if (typeof index !== 'undefined') {
            // Avoid extreme transitions by lerping
            influences[index] = THREE.MathUtils.lerp(
                influences[index],
                value,
                speed
            );
            appliedSuccessfully = true;
            
            if (value > 0) {
                this.activeMorphs.add(targetName);
            } else {
                this.activeMorphs.delete(targetName);
            }
        }
    });

    if (!appliedSuccessfully && this.data.debug && value > 0) {
        console.warn(`Failed to find morph target: ${targetName}`);
    }
},

updateLipsync() {
    if (!this.currentAudio || !this.lipsyncQueue.length) return;
    
    const currentTime = this.currentAudio.currentTime;
    let appliedViseme = false;
    let nextVisemeTime = null;

    // Find current and next viseme timings
    for (let i = 0; i < this.lipsyncQueue.length; i++) {
        const cue = this.lipsyncQueue[i];
        const nextCue = this.lipsyncQueue[i + 1];
        
        // Expand the time range slightly to avoid gaps
        const startTime = Math.max(0, cue.start - 0.02);
        const endTime = nextCue ? nextCue.start : cue.end + 0.02;

        if (currentTime >= startTime && currentTime <= endTime) {
            // Calculate how far we are through this viseme (0-1)
            const progress = Math.min(1, Math.max(0, (currentTime - startTime) / (endTime - startTime)));
            
            // Smooth the intensity using a bell curve for more natural transitions
            const intensity = Math.sin(progress * Math.PI);
            
            // Apply the viseme
            const visemeKey = cue.value;
            if (VISEMES[visemeKey]) {
                this.setViseme(visemeKey, intensity);
                appliedViseme = true;
                
                if (this.data.debug) {
                    console.log(`Applying viseme ${visemeKey} at time ${currentTime.toFixed(3)}, intensity: ${intensity.toFixed(2)}`);
                }
                break;
            }
        }
        
        // Keep track of next viseme time for smooth transitions
        if (currentTime < cue.start && (!nextVisemeTime || cue.start < nextVisemeTime)) {
            nextVisemeTime = cue.start;
        }
    }

    // If no viseme is active but we're approaching the next one, prepare
    if (!appliedViseme && nextVisemeTime) {
        const timeToNext = nextVisemeTime - currentTime;
        if (timeToNext < 0.1) {
            this.setViseme('sil', 0.3);
        } else {
            this.resetViseme();
        }
    }

    // If nothing applies, reset to neutral
    if (!appliedViseme && !nextVisemeTime) {
        this.resetViseme();
    }
},

setViseme(visemeKey, intensity = 1.0) {
    if (!this.morphTargets || !VISEMES[visemeKey]) return;

    // Always maintain some minimal mouth movement for realism
    const baseIntensity = 0.1;
    const finalIntensity = baseIntensity + (intensity * (1 - baseIntensity));

    // Apply the viseme with the calculated intensity
    const morphTarget = VISEMES[visemeKey];
    this.setMorphTarget(morphTarget, finalIntensity, 0.3);
    
    // Always add a bit of mouth opening for more natural look
    this.setMorphTarget('mouthOpen', finalIntensity * 0.4, 0.3);
    
    this.visemeState = visemeKey;
    this.currentIntensity = finalIntensity;
},

handleLipsync(lipsyncData, audio) {
  if (!this.data.enableLipSync) {
      console.warn("Lip sync is disabled");
      return;
  }
  
  // Debug info
  console.log("Starting lip sync with data:", lipsyncData);
  
  // Reset any previous lipsync state
  this.resetLipSync();
  
  // Store the audio for time tracking
  this.currentAudio = audio;
  
  // Process mouth cues
  if (lipsyncData.mouthCues && lipsyncData.mouthCues.length > 0) {
      // Sort cues by time
      this.lipsyncQueue = [...lipsyncData.mouthCues].sort((a, b) => a.start - b.start);
      
      // Add direct timeupdate handler for more precise control
      if (audio) {
          // Remove existing handler if present
          if (this._timeUpdateHandler) {
              this.currentAudio.removeEventListener('timeupdate', this._timeUpdateHandler);
          }
          
          // Create new handler
          this._timeUpdateHandler = () => {
              const currentTime = audio.currentTime;
              this.updateVisemeForTime(currentTime, this.lipsyncQueue);
          };
          
          // Add the handler
          audio.addEventListener('timeupdate', this._timeUpdateHandler);
      }
      
      console.log("Lipsync initialized with", this.lipsyncQueue.length, "mouth cues");
  } else {
      console.warn("No mouth cues found in lipsync data");
  }
},
setBlinkState(isBlinking) {
    this.blinkState = isBlinking;
    
    // Use a faster transition for blinking to make it look more natural
    const blinkSpeed = 0.5;
    
    // Apply symmetric blink to both eyes
    this.setMorphTarget('eyeBlinkLeft', isBlinking ? 1 : 0, blinkSpeed);
    this.setMorphTarget('eyeBlinkRight', isBlinking ? 1 : 0, blinkSpeed);
},

resetViseme() {
    Object.values(VISEMES).forEach(viseme => {
        this.setMorphTarget(viseme, 0, 0.15);
    });
    this.setMorphTarget('mouthOpen', 0, 0.15);
    this.visemeState = null;
},

resetAllMorphTargets() {
    if (!this.morphTargets || Object.keys(this.morphTargets).length === 0) return;
    
    // Use a lower speed for smoother transitions
    this.activeMorphs.forEach(target => {
        this.setMorphTarget(target, 0, 0.5);
    });
    this.activeMorphs.clear();
},

resetLipSync() {
    this.lipsyncQueue = [];
    this.currentAudio = null;
    this.visemeState = null;
    this.lastVisemeTime = 0;
    this.resetViseme();
    
    // Return to default expression
    this.setExpression(this.data.defaultExpression);
},

setExpression(expressionName) {
    if (!this.morphTargets || Object.keys(this.morphTargets).length === 0) return;

    // Get the requested expression or default to neutral
    const expression = FACIAL_EXPRESSIONS[expressionName] || FACIAL_EXPRESSIONS.default;
    
    // If changing expressions, reset all morph targets from the previous expression
    if (this.currentExpression !== expressionName) {
        const prevExpression = FACIAL_EXPRESSIONS[this.currentExpression] || {};
        
        // Reset previous expression morph targets
        Object.keys(prevExpression).forEach(target => {
            // Only reset if the new expression doesn't use this target
            if (expression[target] === undefined) {
                this.setMorphTarget(target, 0, 0.3);
            }
        });
    }

    // Apply new expression
    Object.entries(expression).forEach(([target, value]) => {
        // Don't override blink state with expression
        if (target !== 'eyeBlinkLeft' && target !== 'eyeBlinkRight') {
            this.setMorphTarget(target, value, 0.3);
        }
    });

    this.currentExpression = expressionName;
},

tick() {
    // Update lip sync if active
    if (this.currentAudio && this.lipsyncQueue.length) {
        this.updateLipsync();
    }
},

remove() {
    if (this.blinkInterval) {
        clearInterval(this.blinkInterval);
    }
    
    if (this.morphCheckInterval) {
        clearInterval(this.morphCheckInterval);
    }
    
    this.resetAllMorphTargets();
    this.resetLipSync();
    delete window._dtalkFacialDebug;
}
});
  // Export for use in other components
  if (typeof AFRAME !== 'undefined') {
      AFRAME.MORPH_TARGETS = MORPH_TARGETS;
      AFRAME.FACIAL_EXPRESSIONS = FACIAL_EXPRESSIONS;
      AFRAME.VISEMES = VISEMES;
  }
