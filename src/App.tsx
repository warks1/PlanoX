import { useEffect, useMemo, useRef, useState } from 'react';
import { parseDxf, type DxfParseResult } from './dxf';
import { calibrateDxfToMillimeters } from './dxf-calibration';
import { createPhysicalPlanoXProject, isPlanoXProjectV2, serializePlanoXProject, type PlanoXProjectV2 } from './project-v2';
import { dxfInsUnitsToMillimeters } from './geometry';
import { serializeSvg } from './svg';
import type { CadDocument } from './model';
import PhysicalCadEditor from './PhysicalCadEditor';
import { isPlanoXProject, type PlanoXProject, type ProjectLayer, type ProjectShape } from './project';
import {
  Activity, Box, ChevronDown, Circle, Cloud, Command, Copy, Download,
  FilePlus2, FolderOpen, Grid2X2, Layers, Maximize2, Minus, MousePointer2,
  Move, Pencil, Plus, Printer, Redo2, Ruler, Save, Settings2, Share2,
  Square, Undo2, WandSparkles, Workflow, ZoomIn
} from 'lucide-react';

type Tool = 'select' | 'line' | 'rect' | 'circle';
type Shape = ProjectShape;
type DrawingLayer = ProjectLayer;

const initialShapes: Shape[] = [
  { id: 1, type: 'rect', x1: 230, y1: 150, x2: 530, y2: 370, layerId: 'geometry' },
  { id: 2, type: 'circle', x1: 285, y1: 205, x2: 325, y2: 245, layerId: 'geometry' },
  { id: 3, type: 'circle', x1: 435, y1: 285, x2: 475, y2: 325, layerId: 'geometry' },
];

function App() {
  const [mode, setMode] = useState<'laser' | 'bend'>('bend');
  const [tool, setTool] = useState<Tool>('select');
  const [zoom, setZoom] = useState(1);
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [shapes, setShapes] = useState<Shape[]>(initialShapes);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [layers, setLayers] = useState<DrawingLayer[]>([{id:'geometry',name:'Geometría',visible:true,locked:false,color:'#1458b8'},{id:'imported',name:'Importados',visible:true,locked:false,color:'#16866a'}]);
  const [activeLayerId, setActiveLayerId] = useState('geometry');
  const dragRef = useRef<{ id: number; startX: number; startY: number; shape: Shape } | null>(null);
  const undoStack = useRef<Shape[][]>([]);
  const redoStack = useRef<Shape[][]>([]);
  function recordHistory() { undoStack.current.push(shapes.map(shape => ({...shape}))); if (undoStack.current.length > 100) undoStack.current.shift(); redoStack.current = []; }
  function undo() { const previous = undoStack.current.pop(); if (!previous) return; redoStack.current.push(shapes.map(shape => ({...shape}))); setShapes(previous); setSelectedId(null); }
  function redo() { const next = redoStack.current.pop(); if (!next) return; undoStack.current.push(shapes.map(shape => ({...shape}))); setShapes(next); setSelectedId(null); }
  const [draft, setDraft] = useState<Shape | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [thickness, setThickness] = useState('2.00');
  const [material, setMaterial] = useState('Acero S235');
  const [show3d, setShow3d] = useState(true);
  const [saved, setSaved] = useState(false);
  const [physicalDocument, setPhysicalDocument] = useState<CadDocument | null>(null);
  const [projectReady, setProjectReady] = useState(false);
  const projectJustLoaded = useRef(true);
  useEffect(() => {
    try {
      let loadedPhysical = false;
      const rawV2 = localStorage.getItem('planox-project-v2');
      if (rawV2) {
        const project: unknown = JSON.parse(rawV2);
        if (isPlanoXProjectV2(project) && project.geometry.space === 'mm') {
          setPhysicalDocument(project.geometry.document);
          setLayers(project.layers);
          setActiveLayerId(project.activeLayerId);
          setMaterial(project.material);
          setThickness(project.thickness);
          setSaved(true);
          loadedPhysical = true;
        }
      }
      if (!loadedPhysical) {
        const raw = localStorage.getItem('planox-project-v1');
        if (raw) {
          const project: unknown = JSON.parse(raw);
          if (isPlanoXProject(project)) {
            setShapes(project.shapes);
            setLayers(project.layers);
            setActiveLayerId(project.activeLayerId);
            setMaterial(project.material);
            setThickness(project.thickness);
            nextId.current = Math.max(0, ...project.shapes.map(shape => shape.id)) + 1;
            setSaved(true);
          }
        }
      }
    } catch { /* Si el almacenamiento está dañado, se conserva el documento nuevo. */ }
    setProjectReady(true);
  }, []);
  useEffect(() => {
    if (!projectReady) return;
    if (projectJustLoaded.current) { projectJustLoaded.current = false; return; }
    setSaved(false);
  }, [projectReady, shapes, layers, activeLayerId, material, thickness]);
  function saveProject() {
    try {
      localStorage.setItem('planox-project-v1', JSON.stringify({version:1,shapes,layers,activeLayerId,material,thickness}));
      setSaved(true);
    } catch {
      setSaved(false);
      window.alert('No se pudo guardar en este navegador. Comprueba el espacio disponible o los permisos de almacenamiento.');
    }
  }
  useEffect(() => {
    function handleKeyboard(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && (['INPUT','TEXTAREA','SELECT'].includes(target.tagName) || target.isContentEditable)) return;
      const key = event.key.toLowerCase();
      const command = event.ctrlKey || event.metaKey;
      if (command && key === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo(); else undo();
        return;
      }
      if (command && key === 'y') { event.preventDefault(); redo(); return; }
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedId !== null) {
        event.preventDefault();
        recordHistory();
        setShapes(items => items.filter(shape => shape.id !== selectedId));
        setSelectedId(null);
        return;
      }
      if (event.key === 'Escape') {
        setSelectedId(null);
        setDraft(null);
        setDrawing(false);
        dragRef.current = null;
        return;
      }
      if (key === 'v') setTool('select');
      if (key === 'l') setTool('line');
      if (key === 'r') setTool('rect');
      if (key === 'c') setTool('circle');
    }
    window.addEventListener('keydown', handleKeyboard);
    return () => window.removeEventListener('keydown', handleKeyboard);
  }, [selectedId, shapes, layers, activeLayerId, material, thickness]);

  const [importOpen, setImportOpen] = useState(false);
  const [importMessage, setImportMessage] = useState('');
  const [importName, setImportName] = useState('');
  const [importPreview, setImportPreview] = useState(false);
  const [pendingImportShapes, setPendingImportShapes] = useState<Shape[]>([]);
  const [pendingProject, setPendingProject] = useState<PlanoXProject | null>(null);
  const [pendingPhysicalProject, setPendingPhysicalProject] = useState<PlanoXProjectV2 | null>(null);
  const [pendingDxf, setPendingDxf] = useState<DxfParseResult | null>(null);
  const [calibration, setCalibration] = useState({ ax: '', ay: '', bx: '', by: '', distance: '' });
  const [calibrationError, setCalibrationError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleImportFile(file?: File) {
    if (!file) return;
    setImportName(file.name);
    setPendingProject(null);
    setPendingPhysicalProject(null);
    setPendingDxf(null);
    setCalibrationError('');
    setPendingImportShapes([]);
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext === 'planox') {
      try {
        const parsed: unknown = JSON.parse(await file.text());
        if (isPlanoXProjectV2(parsed)) {
          setPendingPhysicalProject(parsed);
          setImportMessage(parsed.geometry.space === 'mm'
            ? 'Proyecto PlanoX v2 válido: geometría física calibrada en mm. Puedes abrirlo en el editor físico para trabajar directamente con sus medidas.'
            : 'Proyecto PlanoX v2 válido con geometría heredada de lienzo. La apertura directa de v2 está pendiente.');
        } else if (isPlanoXProject(parsed)) {
          setPendingProject(parsed);
          setImportMessage('Proyecto v1 válido: ' + parsed.shapes.length + ' entidades y ' + parsed.layers.length + ' capas. Al abrirlo se sustituirá el documento actual.');
        } else {
          throw new Error('El archivo PlanoX no tiene una estructura válida o pertenece a una versión incompatible.');
        }
      } catch (error) {
        setImportMessage(error instanceof Error ? error.message : 'No se pudo leer el proyecto PlanoX.');
      }
      setImportPreview(true);
      return;
    }
    if (ext === 'dxf') {
      try {
        const parsed = parseDxf(await file.text());
        setPendingDxf(parsed);
        if (!parsed.primitives.length) throw new Error('No se encontraron entidades DXF compatibles dentro de la sección ENTITIES.');
        const xs = parsed.primitives.flatMap(p => p.type === 'circle' ? [p.x1 - Math.abs(p.x2-p.x1), p.x1 + Math.abs(p.x2-p.x1)] : [p.x1,p.x2]);
        const ys = parsed.primitives.flatMap(p => p.type === 'circle' ? [p.y1 - Math.abs(p.x2-p.x1), p.y1 + Math.abs(p.x2-p.x1)] : [p.y1,p.y2]);
        const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
        const spanX = Math.max(maxX-minX, 1), spanY = Math.max(maxY-minY, 1);
        const scale = Math.min(720/spanX, 420/spanY);
        const offsetX = (800-spanX*scale)/2, offsetY = (500-spanY*scale)/2;
        const imported: Shape[] = parsed.primitives.map(p => {
          const id = nextId.current++;
          const tx = (x:number) => offsetX + (x-minX)*scale;
          const ty = (y:number) => offsetY + (maxY-y)*scale;
          return p.type === 'circle'
            ? { id, type:'circle', x1:tx(p.x1), y1:ty(p.y1), x2:tx(p.x1 + Math.abs(p.x2-p.x1)), y2:ty(p.y1), layerId:'imported' }
            : { id, type:'line', x1:tx(p.x1), y1:ty(p.y1), x2:tx(p.x2), y2:ty(p.y2), layerId:'imported' };
        });
        setPendingImportShapes(imported);
        const millimetersPerUnit = dxfInsUnitsToMillimeters(parsed.unitsCode);
        const unitText = parsed.unitsCode === null
          ? 'unidades no declaradas'
          : parsed.unitsCode === 0
            ? 'DXF sin unidad definida'
            : millimetersPerUnit === null
              ? 'código de unidad no reconocido (' + parsed.unitsCode + ')'
              : '1 unidad DXF = ' + millimetersPerUnit + ' mm (factor detectado, todavía no aplicado)';
        const warnings = parsed.unsupported.length ? ' Entidades no interpretadas: ' + parsed.unsupported.join(', ') + '.' : '';
        setImportMessage(imported.length + ' segmentos/figuras detectados. Unidades DXF: ' + unitText + '. La geometría se ajustó visualmente al lienzo; confirma la escala real antes de fabricar.' + warnings);
      } catch (error) {
        setImportMessage(error instanceof Error ? error.message : 'No se pudo leer el DXF.');
      }
      setImportPreview(true);
      return;
    }
    if (ext !== 'svg') {
      setImportMessage('Formato detectado. Todavía no se puede convertir a geometría editable. El original se conserva sin cambios.');
      setImportPreview(true);
      return;
    }
    try {
      const doc = new DOMParser().parseFromString(await file.text(), 'image/svg+xml');
      if (doc.querySelector('parsererror')) throw new Error('El SVG no es válido.');
      const root = doc.documentElement;
      const viewBoxText = root.getAttribute('viewBox');
      const vb = viewBoxText
        ? viewBoxText.trim().split(/[ ,]+/).map(Number)
        : [0, 0, Number.parseFloat(root.getAttribute('width') || '') || 800, Number.parseFloat(root.getAttribute('height') || '') || 500];
      if (vb.length !== 4 || vb.some(value => !Number.isFinite(value)) || vb[2] <= 0 || vb[3] <= 0) {
        throw new Error('El viewBox del SVG no es válido.');
      }
      const scale = Math.min(800 / vb[2], 500 / vb[3]);
      const offsetX = (800 - vb[2] * scale) / 2;
      const offsetY = (500 - vb[3] * scale) / 2;
      const mapPoint = (x:number,y:number) => ({x:offsetX + (x-vb[0])*scale,y:offsetY + (y-vb[1])*scale});
      const imported: Shape[] = [];
      const add = (type: Shape['type'], x1:number, y1:number, x2:number, y2:number) => {
        const a = mapPoint(x1,y1), b = mapPoint(x2,y2);
        imported.push({id:nextId.current++,type,x1:a.x,y1:a.y,x2:b.x,y2:b.y,layerId:'imported'});
      };
      doc.querySelectorAll('rect').forEach(el => { const x=Number(el.getAttribute('x')||0),y=Number(el.getAttribute('y')||0); add('rect',x,y,x+Number(el.getAttribute('width')||0),y+Number(el.getAttribute('height')||0)); });
      doc.querySelectorAll('line').forEach(el => add('line',Number(el.getAttribute('x1')||0),Number(el.getAttribute('y1')||0),Number(el.getAttribute('x2')||0),Number(el.getAttribute('y2')||0)));
      doc.querySelectorAll('circle').forEach(el => { const x=Number(el.getAttribute('cx')||0),y=Number(el.getAttribute('cy')||0),radius=Number(el.getAttribute('r')||0); add('circle',x,y,x+radius,y); });
      if (!imported.length) throw new Error('No se encontraron rectángulos, líneas o círculos básicos. Las rutas SVG complejas aún no se convierten.');
      setPendingImportShapes(imported);
      setImportMessage(imported.length + ' elementos detectados. Revisa la previsualización y confirma para añadirlos al plano. Comprueba escala y unidades antes de fabricar.');
      setImportPreview(true);
    } catch (error) { setImportMessage(error instanceof Error ? error.message : 'No se pudo leer el archivo.'); setImportPreview(true); }
  }

  const svgRef = useRef<SVGSVGElement>(null);
  const nextId = useRef(4);

  const pointerLabel = useMemo(() => 'Entrada activa: ratón · dedo · lápiz digital', []);

  function pointFromEvent(e: React.PointerEvent<SVGSVGElement>) {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const matrix = svg.getScreenCTM();
    let screenX: number, screenY: number;
    if (matrix) {
      const point = svg.createSVGPoint();
      point.x = e.clientX;
      point.y = e.clientY;
      const local = point.matrixTransform(matrix.inverse());
      screenX = local.x;
      screenY = local.y;
    } else {
      screenX = ((e.clientX - rect.left) / rect.width) * 800;
      screenY = ((e.clientY - rect.top) / rect.height) * 500;
    }
    return {
      x: (screenX - 400 * (1 - zoom)) / zoom,
      y: (screenY - 250 * (1 - zoom)) / zoom,
    };
  }

  function drawingPoint(e: React.PointerEvent<SVGSVGElement>) {
    const point = pointFromEvent(e);
    return snapToGrid ? {x:Math.round(point.x/20)*20,y:Math.round(point.y/20)*20} : point;
  }

  function startDrawing(e: React.PointerEvent<SVGSVGElement>) {
    if (tool === 'select') {
      const target = e.target as SVGElement;
      const shapeNode = target.closest('[data-shape-id]');
      const id = shapeNode ? Number(shapeNode.getAttribute('data-shape-id')) : null;
      setSelectedId(id);
      if (id !== null) {
        const shape = shapes.find(item => item.id === id);
        if (shape && layers.find(layer => layer.id === shape.layerId)?.locked) return;
        if (shape) {
          const point = pointFromEvent(e);
          recordHistory();
          dragRef.current = { id, startX: point.x, startY: point.y, shape };
          e.currentTarget.setPointerCapture(e.pointerId);
        }
      }
      return;
    }
    if (layers.find(layer => layer.id === activeLayerId)?.locked) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = drawingPoint(e);
    setDrawing(true);
    setDraft({ id: nextId.current, type: tool, x1: p.x, y1: p.y, x2: p.x, y2: p.y, layerId: activeLayerId });
  }

  function moveDrawing(e: React.PointerEvent<SVGSVGElement>) {
    const drag = dragRef.current;
    if (drag) {
      const point = pointFromEvent(e);
      const dx = point.x - drag.startX, dy = point.y - drag.startY;
      setShapes(current => current.map(shape => shape.id === drag.id ? {
        ...drag.shape, x1: drag.shape.x1 + dx, y1: drag.shape.y1 + dy,
        x2: drag.shape.x2 + dx, y2: drag.shape.y2 + dy
      } : shape));
      return;
    }
    if (!drawing || !draft) return;
    const p = drawingPoint(e);
    setDraft({ ...draft, x2: p.x, y2: p.y });
  }

  function finishDrawing(e: React.PointerEvent<SVGSVGElement>) {
    if (dragRef.current) { dragRef.current = null; return; }
    if (!drawing || !draft) return;
    const p = drawingPoint(e);
    const finished = { ...draft, x2: p.x, y2: p.y };
    const width = Math.abs(finished.x2 - finished.x1);
    const height = Math.abs(finished.y2 - finished.y1);
    const validDraft = finished.type === 'rect' ? width > 4 && height > 4 : Math.hypot(width, height) > 4;
    if (validDraft) {
      recordHistory();
      setShapes(current => [...current, finished]);
      nextId.current += 1;
    }
    setDraft(null);
    setDrawing(false);
  }

  function exportSvg() {
    try {
      const svg = serializeSvg(shapes, layers);
      const blob = new Blob([svg], {type:'image/svg+xml;charset=utf-8'});
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url; anchor.download = 'PlanoX-plano.svg'; anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'No se pudo exportar el SVG.');
    }
  }

  function exportCalibratedDxfProject() {
    if (!pendingDxf) return;
    try {
      const cadDocument = calibrateDxfToMillimeters(pendingDxf, {
        pointA: { x: Number(calibration.ax), y: Number(calibration.ay) },
        pointB: { x: Number(calibration.bx), y: Number(calibration.by) },
        knownDistanceMm: Number(calibration.distance),
        firstId: 1,
        layerId: 'imported',
      });
      const projectLayers = layers.some(layer => layer.id === 'imported')
        ? layers
        : [...layers, { id: 'imported', name: 'Importados', visible: true, locked: false, color: '#16866a' }];
      const project = createPhysicalPlanoXProject(cadDocument, {
        layers: projectLayers,
        activeLayerId: 'imported',
        material,
        thickness,
      });
      const blob = new Blob([serializePlanoXProject(project)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'PlanoX-DXF-calibrado.planox';
      anchor.click();
      URL.revokeObjectURL(url);
      setCalibrationError('');
      setImportMessage('Calibración correcta. Se ha preparado un proyecto PlanoX v2 con geometría física en mm. Este archivo se puede guardar; la edición directa de documentos v2 en el lienzo todavía está pendiente.');
    } catch (error) {
      setCalibrationError(error instanceof Error ? error.message : 'No se pudo calibrar el DXF.');
    }
  }

  function exportProjectFile() {
    const project: PlanoXProject = {version:1,shapes,layers,activeLayerId,material,thickness};
    const blob = new Blob([JSON.stringify(project,null,2)], {type:'application/json;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = 'PlanoX-proyecto.planox'; anchor.click();
    URL.revokeObjectURL(url);
  }

  function openPendingPhysicalProject() {
    if (!pendingPhysicalProject) return;
    const project = pendingPhysicalProject;
    setLayers(project.layers);
    setActiveLayerId(project.activeLayerId);
    setMaterial(project.material);
    setThickness(project.thickness);
    if (project.geometry.space === 'mm') {
      setPhysicalDocument(project.geometry.document);
      setImportMessage('Proyecto físico abierto. El editor trabaja directamente en milímetros.');
    } else {
      setShapes(project.geometry.shapes);
      nextId.current = Math.max(0, ...project.geometry.shapes.map(shape => shape.id)) + 1;
      setImportMessage('Proyecto v2 heredado abierto en coordenadas de lienzo; todavía no tiene escala física calibrada.');
    }
    setSelectedId(null);
    setDraft(null);
    setDrawing(false);
    undoStack.current = [];
    redoStack.current = [];
    setPendingPhysicalProject(null);
    setImportOpen(false);
  }

  function openPendingProject() {
    if (!pendingProject) return;
    setShapes(pendingProject.shapes);
    setLayers(pendingProject.layers);
    setActiveLayerId(pendingProject.activeLayerId);
    setMaterial(pendingProject.material);
    setThickness(pendingProject.thickness);
    nextId.current = Math.max(0, ...pendingProject.shapes.map(shape => shape.id)) + 1;
    setSelectedId(null);
    setDraft(null);
    setDrawing(false);
    undoStack.current = [];
    redoStack.current = [];
    setPendingProject(null);
    setImportOpen(false);
    setImportMessage('Proyecto abierto. Guarda los cambios en este navegador si quieres conservarlos.');
  }

  function updateSelectedCoordinate(key: 'x1' | 'y1' | 'x2' | 'y2', value: string) {
    const number = Number(value);
    if (!Number.isFinite(number) || selectedId === null) return;
    recordHistory();
    setShapes(items => items.map(shape => shape.id === selectedId ? {...shape,[key]:number} : shape));
  }

  function renderShape(s: Shape, preview = false) {
    const common = { stroke: preview ? '#1d70ed' : selectedId === s.id ? '#e28a19' : (layers.find(layer => layer.id === s.layerId)?.color || '#1458b8'), strokeWidth: selectedId === s.id ? 3.5 : 2.4, fill: 'none', vectorEffect: 'non-scaling-stroke' as const, 'data-shape-id': s.id, style: { cursor: tool === 'select' ? 'move' : 'inherit' } };
    const hitTarget = { stroke:'transparent', strokeWidth:48 / zoom, fill:'none', pointerEvents:'stroke' as const, 'data-shape-id':s.id, style:{cursor:tool === 'select' ? 'move' : 'inherit'} };
    if (s.type === 'line') return <g key={s.id}><line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} {...common}/><line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} {...hitTarget}/></g>;
    if (s.type === 'rect') {
      const x=Math.min(s.x1,s.x2), y=Math.min(s.y1,s.y2), width=Math.abs(s.x2-s.x1), height=Math.abs(s.y2-s.y1);
      return <g key={s.id}><rect x={x} y={y} width={width} height={height} rx="2" {...common}/><rect x={x} y={y} width={width} height={height} rx="2" {...hitTarget}/></g>;
    }
    const r = Math.hypot(s.x2-s.x1, s.y2-s.y1);
    return <g key={s.id}><circle cx={s.x1} cy={s.y1} r={r} {...common}/><circle cx={s.x1} cy={s.y1} r={r} {...hitTarget}/></g>;
  }

  if (physicalDocument) {
    return <PhysicalCadEditor
      initialDocument={physicalDocument}
      layers={layers}
      initialActiveLayerId={activeLayerId}
      material={material}
      thickness={thickness}
      onExit={() => setPhysicalDocument(null)}
      onDocumentChange={setPhysicalDocument}
    />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand"><div className="brand-mark">X</div><span>Plano<span className="brand-x">X</span></span></div>
        <nav className="main-nav">
          <button className="nav-item active"><Grid2X2 size={16}/> Inicio</button>
          <button className="nav-item" onClick={() => {setImportOpen(true);setImportPreview(false);setImportMessage('');setPendingImportShapes([]);setPendingProject(null);setPendingPhysicalProject(null);setPendingDxf(null);setCalibrationError('');}}><FolderOpen size={16}/> Importar plano</button>
          <button className="nav-item" disabled title="Función pendiente"><Layers size={16}/> Biblioteca</button>
          <button className="nav-item" disabled title="Función pendiente"><Settings2 size={16}/> Ajustes</button>
        </nav>
        <div className="top-actions"><span className="sync"><Cloud size={17}/> {saved ? 'Guardado local' : 'Cambios sin guardar'}</span><button className="icon-btn" disabled title="Notificaciones pendientes"><Activity size={18}/></button><div className="avatar">PX</div></div>
      </header>

      <main className="workspace">
        <aside className="left-rail">
          <div className="rail-heading">ESPACIO DE TRABAJO</div>
          <button className={tool === 'select' ? 'rail-action selected' : 'rail-action'} onClick={() => setTool('select')}><MousePointer2 size={18}/> Seleccionar</button>
          <button className={tool === 'line' ? 'rail-action selected' : 'rail-action'} onClick={() => setTool('line')}><Pencil size={18}/> Línea</button>
          <button className={tool === 'rect' ? 'rail-action selected' : 'rail-action'} onClick={() => setTool('rect')}><Square size={18}/> Rectángulo</button>
          <button className={tool === 'circle' ? 'rail-action selected' : 'rail-action'} onClick={() => setTool('circle')}><Circle size={18}/> Círculo</button>
          <button className="rail-action" disabled title="Acotación asociativa pendiente"><Ruler size={18}/> Acotar</button>
          <button className="rail-action" disabled title="Herramienta pendiente"><Move size={18}/> Desplazar</button>
          <div className="rail-divider"/>
          <div className="rail-heading">FABRICACIÓN</div>
          <button className={mode === 'bend' ? 'rail-action selected' : 'rail-action'} onClick={() => setMode('bend')}><Workflow size={18}/> Plegadora</button>
          <button className={mode === 'laser' ? 'rail-action selected' : 'rail-action'} onClick={() => setMode('laser')}><Activity size={18}/> Corte láser</button>
          <button className="rail-action" onClick={() => setShow3d(true)}><Box size={18}/> Vista 3D</button>
          <div className="rail-bottom"><div className="help-card"><WandSparkles size={18}/><b>Consejo rápido</b><span>Dibuja y ajusta coordenadas del lienzo desde el panel de propiedades.</span></div></div>
        </aside>

        <section className="center-column">
          <div className="project-bar">
            <div><div className="eyebrow">PROYECTOS / SOPORTE METÁLICO</div><h1>Soporte metálico <span className="draft-tag">Borrador</span></h1></div>
            <div className="project-actions"><button className="soft-btn" onClick={undo} title="Deshacer"><Undo2 size={17}/></button><button className="soft-btn" onClick={redo} title="Rehacer"><Redo2 size={17}/></button><button className="soft-btn" onClick={saveProject}><Save size={16}/> {saved ? 'Guardado' : 'Guardar proyecto'}</button><button className="primary-btn" disabled title="Compartir estará disponible más adelante"><Share2 size={16}/> Compartir</button></div>
          </div>

          <div className="mode-tabs">
            <button className={mode === 'bend' ? 'mode-tab active' : 'mode-tab'} onClick={() => setMode('bend')}><Workflow size={19}/><span><b>Plegadora</b><small>Radios, alas y desarrollo</small></span></button>
            <button className={mode === 'laser' ? 'mode-tab active' : 'mode-tab'} onClick={() => setMode('laser')}><Activity size={19}/><span><b>Corte láser</b><small>Geometría y preparación de corte</small></span></button>
          </div>

          <div className="drawing-toolbar">
            <div className="tool-group">
              <button className={tool === 'select' ? 'tool-btn chosen' : 'tool-btn'} onClick={() => setTool('select')} title="Seleccionar"><MousePointer2 size={17}/></button>
              <button className={tool === 'line' ? 'tool-btn chosen' : 'tool-btn'} onClick={() => setTool('line')} title="Línea"><Pencil size={17}/></button>
              <button className={tool === 'rect' ? 'tool-btn chosen' : 'tool-btn'} onClick={() => setTool('rect')} title="Rectángulo"><Square size={17}/></button>
              <button className={tool === 'circle' ? 'tool-btn chosen' : 'tool-btn'} onClick={() => setTool('circle')} title="Círculo"><Circle size={17}/></button>
              <button className="tool-btn" title="Acotación asociativa pendiente" disabled><Ruler size={17}/></button>
            </div>
            <div className="toolbar-separator"/>
            <div className="toolbar-spacer"/>
            <button className="tool-btn" onClick={undo} title="Deshacer"><Undo2 size={17}/></button><button className="tool-btn" onClick={redo} title="Rehacer"><Redo2 size={17}/></button><button className={snapToGrid ? "tool-btn chosen" : "tool-btn"} onClick={() => setSnapToGrid(value => !value)} title="Ajustar a rejilla (20 unidades)"><Grid2X2 size={17}/></button><button className="tool-btn" onClick={() => setZoom(1)} title="Restablecer zoom al 100%"><Maximize2 size={17}/></button>
          </div>

          <div className="canvas-card">
            <div className="canvas-heading"><div><span className="live-dot"/> Plano 2D <span className="muted">· coordenadas de lienzo</span></div><div className="canvas-meta">Coordenadas internas · sin escala física calibrada</div></div>
            <div className="canvas-area">
              <svg ref={svgRef} viewBox="0 0 800 500" className={tool === 'select' ? 'drawing-svg select-mode' : 'drawing-svg draw-mode'} onPointerDown={startDrawing} onPointerMove={moveDrawing} onPointerUp={finishDrawing} onWheel={e => {e.preventDefault();setZoom(value => Math.max(0.25,Math.min(4,Number((value * (e.deltaY < 0 ? 1.1 : 1/1.1)).toFixed(2)))));}} onPointerCancel={() => {setDrawing(false);setDraft(null);dragRef.current=null;}}>
                <defs><pattern id="smallGrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e8eef8" strokeWidth="1"/></pattern><pattern id="grid" width="100" height="100" patternUnits="userSpaceOnUse"><rect width="100" height="100" fill="url(#smallGrid)"/><path d="M 100 0 L 0 0 0 100" fill="none" stroke="#d7e2f2" strokeWidth="1.2"/></pattern></defs>
                <g transform={`translate(${400 * (1 - zoom)} ${250 * (1 - zoom)}) scale(${zoom})`}>
                  <rect x={-400 * (1 - zoom) / zoom} y={-250 * (1 - zoom) / zoom} width={800 / zoom} height={500 / zoom} fill="url(#grid)"/>
                  {shapes.filter(s => layers.find(layer => layer.id === s.layerId)?.visible !== false).map(s => renderShape(s))}{draft && renderShape(draft, true)}
                </g>
                <g className="origin"><path d="M35 455 H82 M35 455 V410" stroke="#1473e6" strokeWidth="2"/><path d="M82 455 l-7 -4 v8 z M35 410 l-4 7 h8 z" fill="#1473e6"/><text x="88" y="460">X</text><text x="29" y="402">Y</text></g>
              </svg>
              <div className="canvas-floating"><button onClick={() => setZoom(value => Math.max(0.25, Number((value / 1.25).toFixed(2))))} title="Alejar"><Minus size={15}/></button><span>{Math.round(zoom * 100)}%</span><button onClick={() => setZoom(value => Math.min(4, Number((value * 1.25).toFixed(2))))} title="Acercar"><Plus size={15}/></button></div>
              <div className="canvas-hint"><Pencil size={14}/> {tool === 'select' ? 'Toca una entidad para seleccionarla y arrástrala para moverla' : 'Pulsa y arrastra para dibujar'} · Compatible con dedo y stylus</div>
            </div>
            <div className="canvas-footer"><span><span className="live-dot"/> Listo para diseñar</span><span>{shapes.length} elementos · Rejilla activa · Ajuste {snapToGrid ? "activado" : "desactivado"}</span></div>
          </div>
          <div className="bottom-status"><span><span className="live-dot"/> {saved ? 'Proyecto guardado localmente' : 'Cambios en esta sesión'}</span><span>{pointerLabel}</span><span>Versión prototipo 0.1</span></div>
        </section>

        <aside className="right-panel">
          <div className="panel-title">Propiedades <ChevronDown size={16}/></div>
          <div className="property-block"><label>Entidad seleccionada</label>{selectedId === null ? <div className="mini-property"><span>Ninguna</span><b>Selecciona en el plano</b></div> : <>{(() => {const selected = shapes.find(s => s.id === selectedId); return selected ? <><div className="mini-property"><span>ID / tipo</span><b>#{selected.id} · {selected.type}</b></div><label className="entity-layer">Capa de la entidad<select value={selected.layerId} onChange={e => {recordHistory();setShapes(items => items.map(shape => shape.id === selected.id ? {...shape,layerId:e.target.value} : shape));}}>{layers.map(layer => <option key={layer.id} value={layer.id}>{layer.name}</option>)}</select></label><div className="coordinate-grid"><label>X1<input type="number" step="0.1" value={selected.x1.toFixed(1)} onChange={e => updateSelectedCoordinate('x1',e.target.value)}/></label><label>Y1<input type="number" step="0.1" value={selected.y1.toFixed(1)} onChange={e => updateSelectedCoordinate('y1',e.target.value)}/></label><label>X2<input type="number" step="0.1" value={selected.x2.toFixed(1)} onChange={e => updateSelectedCoordinate('x2',e.target.value)}/></label><label>Y2<input type="number" step="0.1" value={selected.y2.toFixed(1)} onChange={e => updateSelectedCoordinate('y2',e.target.value)}/></label></div><button className="print-btn" onClick={() => {recordHistory();setShapes(items => items.filter(s => s.id !== selectedId));setSelectedId(null);}}>Eliminar entidad</button></> : null;})()}</>}</div><div className="property-block"><label>Capas</label><div className="layer-list">{layers.map(layer => <div className="layer-row" key={layer.id}><button className={activeLayerId === layer.id ? 'layer-name active' : 'layer-name'} onClick={() => setActiveLayerId(layer.id)}><span style={{background:layer.color}}/>{layer.name}</button><button title={layer.visible ? 'Ocultar capa' : 'Mostrar capa'} onClick={() => setLayers(items => items.map(item => item.id === layer.id ? {...item,visible:!item.visible} : item))}>{layer.visible ? '◉' : '○'}</button><button title={layer.locked ? 'Desbloquear capa' : 'Bloquear capa'} onClick={() => setLayers(items => items.map(item => item.id === layer.id ? {...item,locked:!item.locked} : item))}>{layer.locked ? '🔒' : '🔓'}</button></div>)}</div><button className="print-btn" onClick={() => {const id='layer-'+Date.now();setLayers(items => [...items,{id,name:'Nueva capa '+(items.length+1),visible:true,locked:false,color:'#8057c7'}]);setActiveLayerId(id);}}>+ Nueva capa</button></div><div className="property-block"><label>Proceso</label><div className="process-chip">{mode === 'bend' ? <Workflow size={17}/> : <Activity size={17}/>} {mode === 'bend' ? 'Plegadora' : 'Corte láser'}</div></div>
          <div className="property-block"><label>Material de referencia</label><select value={material} onChange={e => setMaterial(e.target.value)}><option>Acero S235</option><option>Acero inoxidable 304</option><option>Aluminio 5754</option><option>Galvanizado DX51</option></select></div>
          <div className="property-block"><label>Espesor de referencia</label><div className="stepper"><button onClick={() => setThickness(v => String(Math.max(.5, Number(v)-.5).toFixed(2)))}><Minus size={14}/></button><b>{thickness} mm</b><button onClick={() => setThickness(v => String((Number(v)+.5).toFixed(2)))}><Plus size={14}/></button></div></div>
          {mode === 'bend' && <div className="property-block"><label>Parámetros de ejemplo (sin cálculo)</label><div className="mini-property"><span>Radio interior</span><b>2.00 mm</b></div><div className="mini-property"><span>Ángulo</span><b>90°</b></div><div className="mini-property"><span>Factor K</span><b>0.42</b></div></div>}
          {mode === 'laser' && <div className="property-block"><label>Preparación láser (pendiente)</label><div className="mini-property"><span>Contorno</span><b>Exterior + interior</b></div><div className="mini-property"><span>Unidades</span><b>Milímetros</b></div></div>}
          <div className="property-block"><label>Vistas del plano</label><div className="segmented"><button className={!show3d ? 'on' : ''} onClick={() => setShow3d(false)}>2D</button><button className={show3d ? 'on' : ''} onClick={() => setShow3d(true)}>2D + 3D</button></div></div>
          <div className="property-block"><label>Acotación</label><div className="mini-property"><span>Estado</span><b>Pendiente de implementar</b></div><small className="panel-note">Las cotas visibles no son asociativas ni se utilizan para fabricación.</small></div>
          <div className="panel-bottom"><button className="export-btn" onClick={exportSvg}><Download size={17}/> Exportar SVG</button><button className="print-btn" onClick={exportProjectFile}><Save size={16}/> Exportar proyecto (.planox)</button><button className="print-btn" disabled title="Preparación de impresión pendiente"><Printer size={16}/> Preparar impresión</button></div>
        </aside>
      </main>

      {importOpen && <div className="import-backdrop" onClick={() => setImportOpen(false)}><section className="import-dialog" onClick={e => e.stopPropagation()}><div className="import-dialog-head"><div><b>Importar plano</b><span>Previsualiza el archivo y decide cuándo incorporarlo.</span></div><button onClick={() => setImportOpen(false)}>×</button></div><div className="import-drop" onClick={() => fileInputRef.current?.click()}><FilePlus2 size={28}/><b>Seleccionar archivo</b><span>PlanoX, SVG, DXF, PDF, DWG, STEP, PNG o JPEG</span><small>{importName || 'El archivo original no se modifica'}</small><input ref={fileInputRef} type="file" accept=".planox,.svg,.dxf,.pdf,.dwg,.step,.stp,.png,.jpg,.jpeg" hidden onChange={e => handleImportFile(e.target.files?.[0])}/></div>{importPreview && <div className="import-result"><b>Resultado de la lectura</b><p>{importMessage}</p>{pendingImportShapes.length > 0 && <div className="import-preview-count">{pendingImportShapes.length} entidades listas para incorporar</div>}{pendingDxf && pendingImportShapes.length > 0 && <div className="dxf-calibration"><b>Calibrar escala física (mm)</b><p>Introduce dos puntos que conozcas en las coordenadas originales del DXF y la distancia real entre ellos. No uses coordenadas de pantalla.</p><div className="coordinate-grid"><label>Punto A · X<input type="number" value={calibration.ax} onChange={e => setCalibration(v => ({...v,ax:e.target.value}))}/></label><label>Punto A · Y<input type="number" value={calibration.ay} onChange={e => setCalibration(v => ({...v,ay:e.target.value}))}/></label><label>Punto B · X<input type="number" value={calibration.bx} onChange={e => setCalibration(v => ({...v,bx:e.target.value}))}/></label><label>Punto B · Y<input type="number" value={calibration.by} onChange={e => setCalibration(v => ({...v,by:e.target.value}))}/></label><label>Distancia real (mm)<input type="number" min="0" step="0.01" value={calibration.distance} onChange={e => setCalibration(v => ({...v,distance:e.target.value}))}/></label></div>{calibrationError && <p className="calibration-error">{calibrationError}</p>}<button className="export-btn" onClick={exportCalibratedDxfProject}>Calibrar y guardar proyecto físico (.planox)</button></div>}</div>}<div className="import-notice">Importación inicial: SVG básico y DXF ASCII (LINE, CIRCLE, ARC y LWPOLYLINE). DXF binario y entidades avanzadas, DWG, PDF y STEP siguen pendientes. La escala ajustada al lienzo es visual: verifica unidades y cotas antes de fabricar.</div><div className="import-dialog-actions"><button className="print-btn" onClick={() => {setImportOpen(false);setImportName('');}}>Cerrar</button>{pendingProject ? <button className="export-btn" onClick={openPendingProject}>Abrir proyecto y sustituir actual</button> : pendingPhysicalProject ? <button className="export-btn" onClick={openPendingPhysicalProject}>Abrir proyecto PlanoX v2 en el editor</button> : pendingImportShapes.length > 0 ? <button className="export-btn" onClick={() => {recordHistory();setShapes(current => [...current,...pendingImportShapes]);setLayers(items => items.some(layer => layer.id === 'imported') ? items : [...items,{id:'imported',name:'Importados',visible:true,locked:false,color:'#16866a'}]);setPendingImportShapes([]);setImportMessage('Geometría incorporada al plano. Revisa las dimensiones antes de fabricar.');}}>Añadir al plano</button> : <button className="export-btn" onClick={() => fileInputRef.current?.click()}>Elegir archivo</button>}</div></section></div>}
      {show3d && <section className="preview-strip"><div className="preview-heading"><div><Box size={17}/> Vista previa 3D <span className="muted">· representación conceptual</span></div><button onClick={() => setShow3d(false)}>Ocultar vista</button></div><div className="preview-content"><div className="metal-part"><div className="metal-base"/><div className="metal-back"/><div className="metal-side"/></div><div className="preview-info"><b>Soporte metálico</b><span>{material} · {thickness} mm</span><span>Modelo preliminar: la geometría 3D paramétrica se incorporará en la siguiente etapa.</span></div></div></section>}
      <footer className="app-footer"><span>PlanoX © 2026</span><span>Diseña. Acota. Desarrolla. Corta. Pliega.</span><span>Ayuda y documentación</span></footer>
    </div>
  );
}

export default App;
