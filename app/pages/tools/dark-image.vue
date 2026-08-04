<template>
  <div class="dark-converter">
    <div class="container">
      <div class="header-row">
        <h1>🌓 深色图片转换器</h1>
        <label class="upload-btn">
          <input type="file" @change="handleUpload" accept="image/*" hidden>
          <span>📁 选择图片</span>
        </label>
      </div>
      <p class="subtitle">将浅色示意图转换为深色主题，适配深色背景笔记</p>
      <p v-if="fileName" class="file-name">已选择: {{ fileName }}</p>

      <div class="controls">
        <div class="control-row">
          <div class="control-group">
            <label>背景阈值: {{ backgroundThreshold }}</label>
            <input 
              type="range" 
              v-model.number="backgroundThreshold" 
              min="150" 
              max="250"
            >
          </div>
          <div class="control-group">
            <label>内容亮度: {{ contentBrightness }}</label>
            <input 
              type="range" 
              v-model.number="contentBrightness" 
              min="150" 
              max="255"
            >
          </div>
          <button @click="convertImage" class="convert-btn">
            🔄 转换图片
          </button>
          <button @click="downloadImage" class="download-btn">
            💾 下载转换后的图片
          </button>
        </div>
      </div>


      <div class="preview-section">
        <div class="preview-box">
          <h3>原图</h3>
          <canvas ref="originalCanvas"></canvas>
        </div>
        <div class="preview-box">
          <h3>转换后</h3>
          <canvas ref="convertedCanvas"></canvas>
        </div>
      </div>


    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const originalCanvas = ref(null)
const convertedCanvas = ref(null)
const fileName = ref('')
const backgroundThreshold = ref(220)
const contentBrightness = ref(220)

let originalImage = null

const handleUpload = (event) => {
  const file = event.target.files[0]
  if (!file) return
  
  fileName.value = file.name
  const reader = new FileReader()
  
  reader.onload = (e) => {
    const img = new Image()
    img.onload = () => {
      originalImage = img
      drawOriginal()
      convertImage()
    }
    img.src = e.target.result
  }
  
  reader.readAsDataURL(file)
}

const drawOriginal = () => {
  const canvas = originalCanvas.value
  if (!canvas || !originalImage) return
  
  const ctx = canvas.getContext('2d')
  canvas.width = originalImage.width
  canvas.height = originalImage.height
  
  ctx.drawImage(originalImage, 0, 0)
}

const convertImage = () => {
  if (!originalImage) {
    alert('请先选择一张图片！')
    return
  }
  
  const sourceCanvas = originalCanvas.value
  const targetCanvas = convertedCanvas.value
  const sourceCtx = sourceCanvas.getContext('2d')
  const targetCtx = targetCanvas.getContext('2d')
  
  targetCanvas.width = sourceCanvas.width
  targetCanvas.height = sourceCanvas.height
  
  const imageData = sourceCtx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height)
  const data = imageData.data
  
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    
    const luminance = 0.299 * r + 0.587 * g + 0.114 * b
    
    if (luminance > backgroundThreshold.value) {
      const factor = (255 - luminance) / 255
      data[i] = Math.floor(r * factor * 0.3)
      data[i + 1] = Math.floor(g * factor * 0.3)
      data[i + 2] = Math.floor(b * factor * 0.3)
    } else {
      const factor = contentBrightness.value / Math.max(luminance, 1)
      data[i] = Math.min(255, Math.floor(r * factor))
      data[i + 1] = Math.min(255, Math.floor(g * factor))
      data[i + 2] = Math.min(255, Math.floor(b * factor))
    }
  }
  
  targetCtx.putImageData(imageData, 0, 0)
}

const downloadImage = () => {
  const canvas = convertedCanvas.value
  if (!canvas || !originalImage) {
    alert('请先选择并转换一张图片！')
    return
  }
  
  const link = document.createElement('a')
  link.download = `dark_${fileName.value}`
  link.href = canvas.toDataURL('image/png')
  link.click()
}
</script>

<style scoped>
.dark-converter {
  min-height: 100vh;
  background: #0f0f23;
  color: #e0e0e0;
  padding: 2rem 1rem;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
}

.header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
  gap: 1rem;
}

h1 {
  color: #00d4ff;
  margin: 0;
  font-size: 1.8rem;
  text-shadow: 0 0 20px rgba(0, 212, 255, 0.5);
  flex-shrink: 0;
}

.subtitle {
  color: #a0a0a0;
  margin-bottom: 1.5rem;
  font-size: 1rem;
}

.file-name {
  color: #00d4ff;
  font-size: 0.9rem;
  margin-bottom: 1.5rem;
}

.upload-btn {
  display: inline-block;
  padding: 0.6rem 1.2rem;
  background: #00d4ff;
  color: #0f0f23;
  border-radius: 0.5rem;
  cursor: pointer;
  transition: all 0.3s;
  font-weight: 600;
  font-size: 0.95rem;
  box-shadow: 0 4px 15px rgba(0, 212, 255, 0.4);
  white-space: nowrap;
}

.upload-btn:hover {
  background: #00b8e6;
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 212, 255, 0.6);
}

.controls {
  background: #1a1a2e;
  padding: 1rem;
  border-radius: 0.75rem;
  margin-bottom: 2rem;
  border: 2px solid #00d4ff;
  box-shadow: 0 0 20px rgba(0, 212, 255, 0.2);
}

.control-row {
  display: flex;
  align-items: flex-end;
  gap: 1.5rem;
}

.control-group {
  flex: 1;
}

.control-group label {
  display: block;
  margin-bottom: 0.5rem;
  color: #ffffff;
  font-weight: 500;
  font-size: 0.9rem;
}

.control-group input[type="range"] {
  width: 100%;
  height: 6px;
  background: #2a2a3e;
  border-radius: 3px;
  outline: none;
  cursor: pointer;
}

.control-group input[type="range"]::-webkit-slider-thumb {
  appearance: none;
  width: 16px;
  height: 16px;
  background: #00d4ff;
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 0 0 8px rgba(0, 212, 255, 0.8);
}

.convert-btn {
  padding: 0.6rem 1.5rem;
  background: #ff6b6b;
  color: white;
  border: 2px solid #ff5252;
  border-radius: 0.4rem;
  cursor: pointer;
  font-size: 0.95rem;
  font-weight: 600;
  transition: all 0.3s;
  box-shadow: 0 2px 10px rgba(255, 107, 107, 0.4);
  white-space: nowrap;
  flex-shrink: 0;
}

.convert-btn:hover {
  background: #ff5252;
  transform: translateY(-1px);
  box-shadow: 0 4px 15px rgba(255, 107, 107, 0.6);
}

.preview-section {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
  margin-bottom: 2rem;
}

.preview-box {
  background: #1a1a2e;
  padding: 1rem;
  border-radius: 0.75rem;
  border: 2px solid #00d4ff;
}

.preview-box h3 {
  margin-bottom: 0.75rem;
  color: #00d4ff;
  text-align: center;
  font-size: 1.1rem;
}

.preview-box canvas {
  width: 100%;
  height: auto;
  border-radius: 0.4rem;
  display: block;
  background: #000;
  min-height: 150px;
}

.download-btn {
  display: block;
  margin: 0 auto;
  padding: 0.6rem 1.5rem;
  background: #00ff88;
  color: #0f0f23;
  border: 2px solid #00e67a;
  border-radius: 0.4rem;
  cursor: pointer;
  font-size: 1rem;
  font-weight: 600;
  transition: all 0.3s;
  box-shadow: 0 2px 10px rgba(0, 255, 136, 0.4);
}

.download-btn:hover {
  background: #00e67a;
  transform: translateY(-1px);
  box-shadow: 0 4px 15px rgba(0, 255, 136, 0.6);
}

@media (max-width: 768px) {
  .preview-section {
    grid-template-columns: 1fr;
  }
  
  .header-row {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .control-row {
    flex-direction: column;
    align-items: stretch;
  }
  
  .dark-converter {
    padding: 1rem;
  }
  
  h1 {
    font-size: 1.5rem;
  }
  
  .subtitle {
    font-size: 0.9rem;
  }
}
</style>