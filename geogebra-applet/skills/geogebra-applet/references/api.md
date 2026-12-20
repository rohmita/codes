# GeoGebra Apps API — ringkasan untuk `--on-load-js` & jembatan postMessage

Sumber: dokumentasi resmi *GeoGebra Apps API*. Di `index.html` objek API tersedia sebagai `api`
(di dalam onLoad) dan `window.ggbApi`.

## Membuat objek
- `evalCommand("A=(1,2)\nB=(3,4)")` → bool. Nama perintah **bahasa Inggris**.
- `evalCommandGetLabels(cmd)` → "A,B"
- `evalCommandCAS(str)` → string hasil CAS
- `evalLaTeX("\\frac{x}{2}")`

## Mengatur objek
setValue(nama, angka) · setTextValue · setListValue(nama,i,v) · setCoords(nama,x,y[,z]) ·
setCaption · setColor(nama,r,g,b) · setVisible · setLabelVisible · setLabelStyle(0 nama,1 nama+nilai,2 nilai,3 caption) ·
setFixed(nama, fixed, selectionAllowed) · setTrace · renameObject · setLayer · setLineStyle(0–4) ·
setLineThickness(1–13) · setPointStyle · setPointSize(1–9) · setFilling(0–1) · setDisplayStyle ·
deleteObject · setAuxiliary · showAllObjects()

## Animasi
setAnimating(nama,true) · setAnimationSpeed(nama,v) · startAnimation() · stopAnimation() · isAnimationRunning()

## Membaca
getValue · getValueString · getXcoord/getYcoord/getZcoord · getColor · getVisible · exists ·
getObjectType · getAllObjectNames([tipe]) · getCommandString · getDefinitionString · getLaTeXString ·
isIndependent · isMoveable · getBase64() (simpan state) · setBase64() · getXML/setXML · getPNGBase64(skala, transparan)

## UI / tampilan
setCoordSystem(xmin,xmax,ymin,ymax[,zmin,zmax,yVertical]) · setAxesVisible · setGridVisible ·
setAxisLabels(view,x,y,z) · setAxisSteps · setAxisUnits · setPerspective("AG") · showToolBar ·
showMenuBar · showAlgebraInput · showResetIcon · setCustomToolBar · setMode(id) · enableRightClick ·
enableLabelDrags · enableShiftDragZoom · setSize(w,h) · reset() · newConstruction() · undo/redo ·
setUndoPoint · setRepaintingActive(false/true) (untuk banyak perubahan sekaligus) · setRounding ·
setPointCapture(view, 0 tidak,1 snap grid,2 tetap di grid,3 otomatis) · setOnTheFlyPointCreationActive ·
setGraphicsOptions(1,{bgColor,gridColor,axesColor,grid,gridType,…})

## Listener
registerObjectUpdateListener(nama, fn) · registerUpdateListener(fn(nama)) · registerAddListener ·
registerRemoveListener · registerClickListener · registerObjectClickListener(nama, fn) ·
registerClientListener(fn(event)), dengan event.type seperti "select", "deselect", "dragEnd",
"movingGeos", "addMacro", "editorStart", "editorStop". Pasangan unregister… tersedia.

## Contoh --on-load-js
```js
// umpan balik saat siswa menggeser titik P ke puncak
api.registerObjectUpdateListener("P", function () {
  var ok = Math.abs(api.getXcoord("P")) < 0.05;
  api.setColor("P", ok ? 46 : 21, ok ? 125 : 101, ok ? 50 : 192);
});
```
