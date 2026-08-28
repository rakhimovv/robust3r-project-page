(() => {
  "use strict";

  const state = {
    task: "dropout",
    dropoutPattern: "midskip",
    dropoutScene: "scene01",
    depthSeverity: "rgb_only",
    depthScene: "scene01",
    cameraSeverity: "rgb_only",
    cameraScene: "scene01",
    fusionScene: "sample8",
    reconstructionScene: "scene1"
  };

  const methodFiles = {
    robust3r: "01_Robust3R.mp4",
    pow3r: "02_Pow3R.mp4",
    mapanything: "03_MapAnything.mp4"
  };

  const sceneRoots = {
    dropout: {
      scene01: "robust3r_renders/norgb",
      scene02: "robust3r_renders/norgb2"
    },
    depth: {
      scene01: "robust3r_renders/baddepth",
      scene02: "robust3r_renders/baddepth2"
    },
    camera: {
      scene01: "robust3r_renders/badpose",
      scene02: "robust3r_renders/badpose2"
    }
  };

  const conditionFolders = {
    dropout: {
      rgb_only: "rgb_only",
      midskip: "midskip",
      rgb2_no_rgb_depth_poseintr2: "rgb2_no_rgb_depth_poseintr2"
    },
    depth: {
      rgb_only: "rgb_only",
      medium: "rgb_corrupt_depth_medium",
      strong: "rgb_corrupt_depth_strong"
    },
    camera: {
      rgb_only: "rgb_only",
      medium: "rgb_corrupt_poseintr_medium",
      strong: "rgb_corrupt_poseintr_strong"
    }
  };

  const fusionScenes = {
    sample8: { label: "Scene 1", stem: "sample8_0" },
    sample9: { label: "Scene 2", stem: "sample9_0" },
    sample32: { label: "Scene 3", stem: "sample32_0" }
  };

  const loadedVideoGroups = new Set();

  const reconstructionScenes = {
    scene1: {
      label: "DL3DV · Scene 1",
      image: "robust3r_videos/dl3dv_sample2_0.jpg",
      video: "robust3r_videos/dl3dv_sample2_0.mp4"
    },
    scene2: {
      label: "DL3DV · Scene 2",
      image: "robust3r_videos/dl3dv_sample4_0.jpg",
      video: "robust3r_videos/dl3dv_sample4_0.mp4"
    },
    scene3: {
      label: "ScanNet · Scene 3",
      image: "robust3r_videos/scannet_sample0_0.jpg",
      video: "robust3r_videos/scannet_sample0_0.mp4"
    },
    scene4: {
      label: "ScanNet · Scene 4",
      image: "robust3r_videos/scannet_sample1_0.jpg",
      video: "robust3r_videos/scannet_sample1_0.mp4"
    }
  };

  function setActiveButton(selector, activeButton) {
    document.querySelectorAll(selector).forEach((button) => {
      button.classList.toggle("is-active", button === activeButton);
    });
  }

  function setTask(task) {
    state.task = task;
    document.querySelectorAll("[data-task]").forEach((button) => {
      const active = button.dataset.task === task;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
    });
    document.querySelectorAll("[data-task-panel]").forEach((panel) => {
      const active = panel.dataset.taskPanel === task;
      panel.classList.toggle("is-active", active);
      panel.hidden = !active;
    });

    if (!loadedVideoGroups.has(task)) refreshGroup(task);
  }

  function videoPath(group, method) {
    const scene =
      group === "dropout" ? state.dropoutScene :
      group === "depth" ? state.depthScene :
      state.cameraScene;
    const condition =
      group === "dropout" ? state.dropoutPattern :
      group === "depth" ? state.depthSeverity :
      state.cameraSeverity;

    return `${sceneRoots[group][scene]}/${conditionFolders[group][condition]}/${methodFiles[method]}`;
  }

  function showInitialFrame(video) {
    const seekToFrame = () => {
      if (video.readyState < 1) return;

      const target = Number.isFinite(video.duration) && video.duration > 0
        ? Math.min(0.001, video.duration)
        : 0;

      try {
        video.currentTime = target;
      } catch {
        // Some browsers reject seeks before the media pipeline is ready.
      }
    };

    if (video.readyState >= 1) {
      seekToFrame();
      return;
    }

    video.addEventListener("loadedmetadata", seekToFrame, { once: true });
  }

  function refreshGroup(group) {
    const container = document.querySelector(`[data-video-group="${group}"]`);
    if (!container) return;

    container.querySelectorAll("video[data-method]").forEach((video) => {
      const wasPlaying = !video.paused;
      video.src = videoPath(group, video.dataset.method);
      video.preload = "metadata";
      video.load();
      showInitialFrame(video);
      if (wasPlaying) {
        video.play().catch(() => {});
      }
    });

    loadedVideoGroups.add(group);

    if (group === "dropout") {
      const timeline = document.querySelector('[data-timeline="dropout"]');
      const depthTimeline = document.querySelector('[data-depth-timeline="dropout"]');
      timeline.classList.toggle("rgb-only", state.dropoutPattern === "rgb_only");
      timeline.classList.toggle("middle50", state.dropoutPattern === "midskip");
      timeline.classList.toggle("alternating", state.dropoutPattern === "rgb2_no_rgb_depth_poseintr2");
      depthTimeline.classList.toggle("depth-empty", state.dropoutPattern === "rgb_only");
      depthTimeline.classList.toggle("depth-full", state.dropoutPattern !== "rgb_only");
    }
  }

  function refreshFusion() {
    const scene = fusionScenes[state.fusionScene];
    const container = document.querySelector('[data-video-group="prior-fusion"]');
    if (!scene || !container) return;

    container.querySelectorAll("video[data-fusion-render]").forEach((video) => {
      const wasPlaying = !video.paused;
      video.src = `qualitative/${scene.stem}_${video.dataset.fusionRender}.mp4`;
      video.preload = "metadata";
      video.load();
      showInitialFrame(video);
      if (wasPlaying) video.play().catch(() => {});
    });

    const caption = container.querySelector("[data-fusion-caption]");
    if (caption) caption.textContent = scene.label;
  }

  function refreshReconstructionGallery() {
    const scene = reconstructionScenes[state.reconstructionScene];
    if (!scene) return;

    const image = document.querySelector("[data-reconstruction-image]");
    const video = document.querySelector("[data-reconstruction-video]");
    const caption = document.querySelector("[data-reconstruction-caption]");

    if (image) {
      image.src = scene.image;
      image.alt = `Representative ${scene.label} input image`;
    }

    if (video) {
      video.src = scene.video;
      video.preload = "metadata";
      video.load();
      showInitialFrame(video);
      if (video.autoplay) video.play().catch(() => {});
    }

    if (caption) caption.textContent = scene.label;
  }

  function loadWhenVisible(selector, callback) {
    const target = document.querySelector(selector);
    if (!target) return;

    if (!("IntersectionObserver" in window)) {
      callback();
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      callback();
    }, { rootMargin: "250px 0px" });

    observer.observe(target);
  }

  function syncGroup(group, button) {
    const videos = [...document.querySelectorAll(`[data-video-group="${group}"] video`)];
    const allPlaying = videos.length > 0 && videos.every((video) => !video.paused);

    if (allPlaying) {
      videos.forEach((video) => video.pause());
      button.textContent = group === "prior-fusion" ? "Play pair" : "Play all";
      return;
    }

    videos.forEach((video) => {
      video.currentTime = 0;
      video.play().catch(() => {});
    });
    button.textContent = group === "prior-fusion" ? "Pause pair" : "Pause all";
  }

  const taskButtons = [...document.querySelectorAll("[data-task]")];
  taskButtons.forEach((button, index) => {
    button.addEventListener("click", () => setTask(button.dataset.task));
    button.addEventListener("keydown", (event) => {
      const isPrevious = event.key === "ArrowLeft" || event.key === "ArrowUp";
      const isNext = event.key === "ArrowRight" || event.key === "ArrowDown";
      const isBoundary = event.key === "Home" || event.key === "End";
      if (!isPrevious && !isNext && !isBoundary) return;

      event.preventDefault();
      const nextIndex = event.key === "Home" ? 0 :
        event.key === "End" ? taskButtons.length - 1 :
        (index + (isPrevious ? -1 : 1) + taskButtons.length) % taskButtons.length;
      const nextButton = taskButtons[nextIndex];
      nextButton.focus();
      setTask(nextButton.dataset.task);
    });
  });

  document.querySelectorAll("[data-dropout-pattern]").forEach((button) => {
    button.addEventListener("click", () => {
      state.dropoutPattern = button.dataset.dropoutPattern;
      setActiveButton("[data-dropout-pattern]", button);
      refreshGroup("dropout");
    });
  });

  document.querySelectorAll("[data-dropout-scene]").forEach((button) => {
    button.addEventListener("click", () => {
      state.dropoutScene = button.dataset.dropoutScene;
      setActiveButton("[data-dropout-scene]", button);
      refreshGroup("dropout");
    });
  });

  document.querySelectorAll("[data-depth-severity]").forEach((button) => {
    button.addEventListener("click", () => {
      state.depthSeverity = button.dataset.depthSeverity;
      setActiveButton("[data-depth-severity]", button);
      refreshGroup("depth");
    });
  });

  document.querySelectorAll("[data-depth-scene]").forEach((button) => {
    button.addEventListener("click", () => {
      state.depthScene = button.dataset.depthScene;
      setActiveButton("[data-depth-scene]", button);
      refreshGroup("depth");
    });
  });

  document.querySelectorAll("[data-camera-severity]").forEach((button) => {
    button.addEventListener("click", () => {
      state.cameraSeverity = button.dataset.cameraSeverity;
      setActiveButton("[data-camera-severity]", button);
      refreshGroup("camera");
    });
  });

  document.querySelectorAll("[data-camera-scene]").forEach((button) => {
    button.addEventListener("click", () => {
      state.cameraScene = button.dataset.cameraScene;
      setActiveButton("[data-camera-scene]", button);
      refreshGroup("camera");
    });
  });

  document.querySelectorAll("[data-fusion-scene]").forEach((button) => {
    button.addEventListener("click", () => {
      state.fusionScene = button.dataset.fusionScene;
      setActiveButton("[data-fusion-scene]", button);
      refreshFusion();
    });
  });

  document.querySelectorAll("[data-reconstruction-scene]").forEach((button) => {
    button.addEventListener("click", () => {
      state.reconstructionScene = button.dataset.reconstructionScene;
      setActiveButton("[data-reconstruction-scene]", button);
      refreshReconstructionGallery();
    });
  });

  document.querySelectorAll("[data-sync-group]").forEach((button) => {
    button.addEventListener("click", () => syncGroup(button.dataset.syncGroup, button));
  });

  const copyBibtexButton = document.querySelector(".copy-bibtex");
  if (copyBibtexButton) {
    copyBibtexButton.addEventListener("click", async (event) => {
      const button = event.currentTarget;
      const text = document.getElementById("bibtex-code").innerText;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        textarea.remove();
      }
      button.textContent = "Copied!";
      setTimeout(() => { button.textContent = "Copy"; }, 1400);
    });
  }

  setTask("dropout");
  loadWhenVisible("#prior-fusion", refreshFusion);
  loadWhenVisible("#gallery", refreshReconstructionGallery);
})();
