# 🧪 Molecule Studio

An AI-powered 3D molecular visualization platform that brings chemistry to life through interactive 3D models and real-time chemical reaction animations.

![Molecule Studio](https://img.shields.io/badge/React-18.2.0-blue) ![Three.js](https://img.shields.io/badge/Three.js-0.158.0-green) ![AI Powered](https://img.shields.io/badge/AI-Google%20Gemini-orange)

## ✨ Features

### 🔬 Molecule Mode
- **AI-Generated Molecules**: Enter any molecule name and get accurate 3D structures
- **Interactive 3D Visualization**: Rotate, zoom, and explore molecules in real-time
- **Detailed Molecular Data**: View molecular weight, properties, and structural information
- **Professional Chemistry Interface**: Clean, intuitive design for educational use

### 🔥 Reaction Mode
- **Chemical Reaction Visualization**: See reactants and products side-by-side
- **Energy Visualization**: Animated energy indicators for exothermic/endothermic reactions
- **Reaction Equations**: Display balanced chemical equations
- **Real-time Animation**: Dynamic energy flow visualization

### 🎮 Interactive Controls
- **Mouse Controls**: Drag to rotate, scroll to zoom
- **Smart Suggestions**: Pre-built molecule and reaction suggestions
- **Mode Toggle**: Switch between molecule and reaction visualization
- **Error Handling**: User-friendly error messages

## 🚀 Tech Stack

- **Frontend**: React 18 with modern hooks
- **3D Graphics**: Three.js for WebGL rendering
- **AI Integration**: Google Gemini API for molecular data generation
- **Styling**: Tailwind CSS for responsive design
- **Build Tool**: Vite for fast development and building

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/fnmalic/molecule-studio.git
   cd molecule-studio
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create a `.env` file in the root directory:
   ```env
   VITE_GEMINI_API_KEY=your_google_gemini_api_key_here
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to `http://localhost:3000`

## 🔑 Getting Your API Key

1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Add it to your `.env` file as `VITE_GEMINI_API_KEY`

## 🎯 Usage

### Molecule Visualization
1. Make sure you're in **Molecule Mode** (⚛️ button)
2. Enter a molecule name (e.g., "water", "caffeine", "aspirin")
3. Click **Visualize** or select from suggestions
4. Explore the 3D model with mouse controls

### Reaction Visualization
1. Switch to **Reaction Mode** (🔥 button)
2. Enter a reaction name (e.g., "combustion of methane", "photosynthesis")
3. Click **Visualize** or select from suggestions
4. Watch the animated reaction with energy visualization

### Suggested Examples

**Molecules:**
- Water (H₂O)
- Ammonia (NH₃)
- Methane (CH₄)
- Ethylene (C₂H₄)
- Carbon Dioxide (CO₂)

**Reactions:**
- Combustion of Methane
- Photosynthesis
- Water Electrolysis
- Ammonia Synthesis
- Acid-Base Neutralization

## 🏗️ Project Structure

```
molecule-studio/
├── src/
│   ├── App.jsx          # Main app component
│   ├── main.jsx         # React entry point
│   └── index.css        # Global styles
├── index.jsx            # MoleculeStudio component
├── index.html           # HTML template
├── package.json         # Dependencies and scripts
├── vite.config.js       # Vite configuration
├── tailwind.config.js   # Tailwind CSS config
└── README.md           # This file
```

## 🛠️ Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

### Key Components

- **Scene Initialization**: Three.js scene setup with lighting and camera
- **AI Integration**: Google Gemini API calls for molecular data
- **3D Rendering**: Dynamic molecule and reaction visualization
- **User Interface**: React components with Tailwind styling

## 🎨 Inspiration

This project was inspired by Claude's Artifacts feature, with the goal of creating a more specialized and feature-rich molecular visualization tool. The combination of AI-generated data with interactive 3D graphics creates an engaging educational experience.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request. For major changes, please open an issue first to discuss what you would like to change.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Three.js** - For amazing 3D graphics capabilities
- **Google Gemini** - For AI-powered molecular data generation
- **React** - For the component-based architecture
- **Claude's Artifacts** - For the initial inspiration


⭐ If you found this project helpful, please give it a star on GitHub!## 📞
 Contact

Created by **FNMALIC** - feel free to contact me!

- 🐙 **GitHub**: [https://github.com/FNMALIC](https://github.com/FNMALIC)
- 💼 **LinkedIn**: [Fonkou Nixon](https://www.linkedin.com/in/fonkou-nixon-832925229/)
- 📱 **WhatsApp**: [+237 697 122 421](https://wa.me/237697122421)

---

⭐ If you found this project helpful, please give it a star on GitHub!