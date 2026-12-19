import { DiagramEdge, DiagramNode, DiagramPage, EdgeMarker } from './types';

export function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtmlText(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function markerToDrawio(marker: EdgeMarker | undefined, isStart: boolean): string {
  const prefix = isStart ? 'startArrow' : 'endArrow';
  const fillPrefix = isStart ? 'startFill' : 'endFill';
  const sizePrefix = isStart ? 'startSize' : 'endSize';
  if (!marker || marker === 'none') {
    return `${prefix}=none;`;
  }
  switch (marker) {
    case 'arrow':
      return `${prefix}=block;${fillPrefix}=1;${sizePrefix}=7;`;
    case 'openArrow':
      return `${prefix}=open;${fillPrefix}=0;${sizePrefix}=8;`;
    case 'hollowTriangle':
      return `${prefix}=block;${fillPrefix}=0;${sizePrefix}=10;`;
    case 'diamond':
      return `${prefix}=diamond;${fillPrefix}=1;${sizePrefix}=10;`;
    case 'erOne':
      return `${prefix}=ERone;${fillPrefix}=0;${sizePrefix}=10;`;
    case 'erMany':
      return `${prefix}=ERmany;${fillPrefix}=0;${sizePrefix}=10;`;
    case 'erZeroToOne':
      return `${prefix}=ERzeroToOne;${fillPrefix}=0;${sizePrefix}=10;`;
    case 'erZeroToMany':
      return `${prefix}=ERzeroToMany;${fillPrefix}=0;${sizePrefix}=10;`;
    case 'erOneToMany':
      return `${prefix}=ERoneToMany;${fillPrefix}=0;${sizePrefix}=10;`;
  }
}

function buildClassHtml(node: DiagramNode): string {
  const headerBg = node.headerFill ?? '#e2e8f0';
  const borderCol = node.stroke;
  const stereo = node.stereotype
    ? `<div style="font-size:10px;font-weight:500;color:#475569;margin-bottom:2px;">&laquo;${escapeHtmlText(node.stereotype)}&raquo;</div>`
    : '';
  const attrsHtml = (node.attributes ?? [])
    .map((line) => `<div style="padding:1px 0;font-family:JetBrains Mono,monospace;font-size:10.5px;">${escapeHtmlText(line)}</div>`)
    .join('');
  const methodsHtml = (node.methods ?? [])
    .map((line) => `<div style="padding:1px 0;font-family:JetBrains Mono,monospace;font-size:10.5px;">${escapeHtmlText(line)}</div>`)
    .join('');

  if (node.kind === 'enum') {
    return [
      `<div style="text-align:left;width:100%;height:100%;box-sizing:border-box;">`,
      `<div style="background:${headerBg};border-bottom:1px solid ${borderCol};padding:5px 8px;text-align:center;">`,
      stereo,
      `<div style="font-weight:700;font-size:11.5px;color:#0f172a;">${escapeHtmlText(node.title)}</div>`,
      `</div>`,
      `<div style="padding:6px 8px;font-size:10.5px;color:#1e293b;line-height:1.45;">`,
      attrsHtml,
      `</div>`,
      `</div>`,
    ].join('');
  }

  return [
    `<div style="text-align:left;width:100%;height:100%;box-sizing:border-box;">`,
    `<div style="background:${headerBg};border-bottom:1.5px solid ${borderCol};padding:6px 10px;text-align:center;">`,
    stereo,
    `<div style="font-weight:700;font-size:12.5px;color:#0f172a;">${escapeHtmlText(node.title)}</div>`,
    `</div>`,
    `<div style="padding:6px 10px;border-bottom:1px solid ${borderCol};color:#1e293b;line-height:1.45;">`,
    attrsHtml || '<div style="color:#94a3b8;font-style:italic;font-size:10px;">—</div>',
    `</div>`,
    `<div style="padding:6px 10px;color:#0f172a;line-height:1.45;">`,
    methodsHtml || '<div style="color:#94a3b8;font-style:italic;font-size:10px;">—</div>',
    `</div>`,
    `</div>`,
  ].join('');
}

function buildTableHtml(node: DiagramNode): string {
  const headerBg = node.headerFill ?? '#1e293b';
  const rows = (node.columns ?? [])
    .map((col) => {
      const badgeColor =
        col.constraint?.includes('PK') && col.constraint?.includes('FK')
          ? '#7c3aed'
          : col.constraint?.includes('PK')
          ? '#b45309'
          : col.constraint?.includes('FK')
          ? '#1d4ed8'
          : col.constraint?.includes('UQ')
          ? '#0f766e'
          : '#64748b';
      return [
        `<tr style="border-bottom:1px solid #e2e8f0;">`,
        `<td style="padding:2px 6px;font-weight:700;font-size:9.5px;color:${badgeColor};width:44px;white-space:nowrap;">${escapeHtmlText(col.constraint ?? '')}</td>`,
        `<td style="padding:2px 6px;font-family:JetBrains Mono,monospace;font-size:10.5px;color:#0f172a;white-space:nowrap;">${escapeHtmlText(col.name)}</td>`,
        `<td style="padding:2px 6px;font-family:JetBrains Mono,monospace;font-size:10px;color:#475569;text-align:right;white-space:nowrap;">${escapeHtmlText(col.type)}</td>`,
        `</tr>`,
      ].join('');
    })
    .join('');

  return [
    `<div style="width:100%;height:100%;box-sizing:border-box;text-align:left;">`,
    `<div style="background:${headerBg};color:#ffffff;padding:6px 10px;font-weight:700;font-size:12px;letter-spacing:0.01em;border-bottom:1px solid ${node.stroke};">`,
    escapeHtmlText(node.title),
    node.subtitle
      ? `<span style="font-weight:400;font-size:9.5px;opacity:0.85;margin-left:6px;">${escapeHtmlText(node.subtitle)}</span>`
      : '',
    `</div>`,
    `<table style="width:100%;border-collapse:collapse;background:#ffffff;">${rows}</table>`,
    `</div>`,
  ].join('');
}

function buildStateHtml(node: DiagramNode): string {
  const headerBg = node.headerFill ?? '#f1f5f9';
  const lines = (node.lines ?? [])
    .map((line) => `<div style="padding:1px 0;font-size:10.5px;line-height:1.4;">${escapeHtmlText(line)}</div>`)
    .join('');
  return [
    `<div style="width:100%;height:100%;box-sizing:border-box;text-align:left;">`,
    `<div style="background:${headerBg};border-bottom:1px solid ${node.stroke};padding:5px 10px;text-align:center;font-weight:700;font-size:12px;color:#0f172a;">`,
    escapeHtmlText(node.title),
    `</div>`,
    `<div style="padding:7px 10px;color:#334155;">${lines}</div>`,
    `</div>`,
  ].join('');
}

function nodeToDrawio(node: DiagramNode): string {
  const g = `<mxGeometry x="${node.x}" y="${node.y}" width="${node.width}" height="${node.height}" as="geometry" />`;
  let value = '';
  let style = '';

  switch (node.kind) {
    case 'title':
      value = `<b>${escapeHtmlText(node.title)}</b>${node.subtitle ? `<br/><span style="font-size:11px;color:#475569;">${escapeHtmlText(node.subtitle)}</span>` : ''}`;
      style = 'text;html=1;strokeColor=none;fillColor=none;align=center;verticalAlign=middle;whiteSpace=wrap;fontFamily=Plus Jakarta Sans;fontSize=16;fontColor=#0f172a;';
      break;
    case 'frame':
      value = escapeHtmlText(node.title);
      style = `shape=umlFrame;whiteSpace=wrap;html=1;pointerEvents=0;fillColor=${node.fill};strokeColor=${node.stroke};strokeWidth=1.5;fontStyle=1;fontSize=12;fontColor=#0f172a;width=180;height=28;align=center;verticalAlign=middle;`;
      break;
    case 'boundary':
      value = `<b style="font-size:13px;">${escapeHtmlText(node.title)}</b>`;
      style = `rounded=0;whiteSpace=wrap;html=1;verticalAlign=top;align=center;spacingTop=10;fillColor=${node.fill};strokeColor=${node.stroke};strokeWidth=2;fontColor=#0f172a;container=0;`;
      break;
    case 'swimlane':
      value = escapeHtmlText(node.title);
      style = `swimlane;whiteSpace=wrap;html=1;startSize=38;horizontal=1;fillColor=${node.headerFill ?? '#e2e8f0'};swimlaneFillColor=${node.fill};strokeColor=${node.stroke};strokeWidth=1.2;fontStyle=1;fontSize=12;fontColor=${node.textColor ?? '#0f172a'};collapsible=0;`;
      break;
    case 'actor':
      value = escapeHtmlText(node.stereotype ? `«${node.stereotype}»\n${node.title}` : node.title);
      style = `shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;html=1;outlineConnect=0;fillColor=${node.fill};strokeColor=${node.stroke};strokeWidth=1.5;fontStyle=1;fontSize=11;fontColor=#0f172a;`;
      break;
    case 'usecase':
      value = escapeHtmlText(node.title);
      style = `ellipse;whiteSpace=wrap;html=1;fillColor=${node.fill};strokeColor=${node.stroke};strokeWidth=1.5;fontSize=11;fontColor=${node.textColor ?? '#0f172a'};align=center;verticalAlign=middle;spacing=6;`;
      break;
    case 'action':
      value = node.subtitle
        ? `<b>${escapeHtmlText(node.title)}</b><br/><span style="font-size:10px;color:#475569;">${escapeHtmlText(node.subtitle)}</span>`
        : escapeHtmlText(node.title);
      style = `rounded=1;arcSize=18;whiteSpace=wrap;html=1;fillColor=${node.fill};strokeColor=${node.stroke};strokeWidth=1.4;fontSize=11;fontColor=${node.textColor ?? '#0f172a'};spacing=6;`;
      break;
    case 'decision':
    case 'choice':
    case 'merge':
      value = node.kind === 'merge' ? '' : escapeHtmlText(node.title);
      style = `rhombus;whiteSpace=wrap;html=1;fillColor=${node.fill};strokeColor=${node.stroke};strokeWidth=1.4;fontSize=10;fontColor=#0f172a;fontStyle=1;`;
      break;
    case 'start':
      value = '';
      style = `ellipse;html=1;shape=startState;fillColor=#0f172a;strokeColor=#0f172a;`;
      break;
    case 'end':
      value = '';
      style = `ellipse;html=1;shape=endState;fillColor=#0f172a;strokeColor=#0f172a;`;
      break;
    case 'flowEnd':
      value = '×';
      style = `ellipse;whiteSpace=wrap;html=1;fillColor=#ffffff;strokeColor=${node.stroke};strokeWidth=1.8;fontSize=16;fontStyle=1;fontColor=${node.stroke};align=center;verticalAlign=middle;`;
      break;
    case 'state':
      value = buildStateHtml(node);
      style = `rounded=1;arcSize=12;whiteSpace=wrap;html=1;overflow=hidden;fillColor=${node.fill};strokeColor=${node.stroke};strokeWidth=1.5;align=left;verticalAlign=top;spacing=0;`;
      break;
    case 'class':
    case 'enum':
      value = buildClassHtml(node);
      style = `rounded=0;whiteSpace=wrap;html=1;overflow=hidden;fillColor=${node.fill};strokeColor=${node.stroke};strokeWidth=1.4;align=left;verticalAlign=top;spacing=0;`;
      break;
    case 'table':
      value = buildTableHtml(node);
      style = `rounded=0;whiteSpace=wrap;html=1;overflow=hidden;fillColor=${node.fill};strokeColor=${node.stroke};strokeWidth=1.4;align=left;verticalAlign=top;spacing=0;`;
      break;
    case 'note':
    case 'legend':
      value = `<b>${escapeHtmlText(node.title)}</b>${(node.lines ?? []).map((l) => `<br/>${escapeHtmlText(l)}`).join('')}`;
      style = `shape=note;whiteSpace=wrap;html=1;backgroundOutline=1;darkOpacity=0.05;size=14;align=left;verticalAlign=top;spacing=8;fillColor=${node.fill};strokeColor=${node.stroke};strokeWidth=1.2;fontSize=10.5;fontColor=${node.textColor ?? '#334155'};`;
      break;
  }

  return `        <mxCell id="${escapeXml(node.id)}" value="${escapeXml(value)}" style="${escapeXml(style)}" vertex="1" parent="1">\n          ${g}\n        </mxCell>`;
}

function edgeToDrawio(edge: DiagramEdge): string {
  const dashed = edge.dashed ? 'dashed=1;dashPattern=6 4;' : '';
  const stroke = edge.stroke ?? '#334155';
  const strokeWidth = edge.strokeWidth ?? 1.4;
  const anchors = [
    edge.exitX !== undefined ? `exitX=${edge.exitX};exitY=${edge.exitY ?? 0.5};exitDx=0;exitDy=0;` : '',
    edge.entryX !== undefined ? `entryX=${edge.entryX};entryY=${edge.entryY ?? 0.5};entryDx=0;entryDy=0;` : '',
  ].join('');
  const style = [
    'html=1;',
    'rounded=0;',
    edge.waypoints && edge.waypoints.length > 0 ? 'edgeStyle=none;' : 'edgeStyle=orthogonalEdgeStyle;',
    dashed,
    `strokeColor=${stroke};`,
    `strokeWidth=${strokeWidth};`,
    'fontSize=10;',
    'fontColor=#1e293b;',
    'labelBackgroundColor=#ffffff;',
    markerToDrawio(edge.startMarker, true),
    markerToDrawio(edge.endMarker, false),
    anchors,
  ].join('');

  const fullLabel = [edge.label, edge.sublabel].filter(Boolean).join('\n');
  const pointsXml =
    edge.waypoints && edge.waypoints.length > 0
      ? `\n            <Array as="points">\n${edge.waypoints
          .map((p) => `              <mxPoint x="${p.x}" y="${p.y}" />`)
          .join('\n')}\n            </Array>`
      : '';

  const cell = `        <mxCell id="${escapeXml(edge.id)}" value="${escapeXml(fullLabel)}" style="${escapeXml(style)}" edge="1" parent="1" source="${escapeXml(edge.source)}" target="${escapeXml(edge.target)}">\n          <mxGeometry relative="1" as="geometry">${pointsXml}\n          </mxGeometry>\n        </mxCell>`;

  const extraLabels: string[] = [];
  if (edge.sourceLabel) {
    extraLabels.push(
      `        <mxCell id="${escapeXml(edge.id)}_srcLbl" value="${escapeXml(edge.sourceLabel)}" style="edgeLabel;html=1;align=center;verticalAlign=middle;resizable=0;points=[];fontSize=10;fontStyle=1;fontColor=${escapeXml(stroke)};labelBackgroundColor=#ffffff;" vertex="1" connectable="0" parent="${escapeXml(edge.id)}">\n          <mxGeometry x="-0.82" relative="1" as="geometry"><mxPoint y="-10" as="offset" /></mxGeometry>\n        </mxCell>`
    );
  }
  if (edge.targetLabel) {
    extraLabels.push(
      `        <mxCell id="${escapeXml(edge.id)}_tgtLbl" value="${escapeXml(edge.targetLabel)}" style="edgeLabel;html=1;align=center;verticalAlign=middle;resizable=0;points=[];fontSize=10;fontStyle=1;fontColor=${escapeXml(stroke)};labelBackgroundColor=#ffffff;" vertex="1" connectable="0" parent="${escapeXml(edge.id)}">\n          <mxGeometry x="0.82" relative="1" as="geometry"><mxPoint y="-10" as="offset" /></mxGeometry>\n        </mxCell>`
    );
  }
  return [cell, ...extraLabels].join('\n');
}

export function serializePageToDiagramXml(page: DiagramPage): string {
  const sortedNodes = [...page.nodes].sort((a, b) => (a.z ?? 0) - (b.z ?? 0));
  const cells = [
    ...sortedNodes.map(nodeToDrawio),
    ...page.edges.map(edgeToDrawio),
  ].join('\n');

  return [
    `  <diagram id="${escapeXml(page.id)}" name="${escapeXml(page.tabName)}">`,
    `    <mxGraphModel dx="1422" dy="794" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="${page.width}" pageHeight="${page.height}" math="0" shadow="0">`,
    `      <root>`,
    `        <mxCell id="0" />`,
    `        <mxCell id="1" parent="0" />`,
    cells,
    `      </root>`,
    `    </mxGraphModel>`,
    `  </diagram>`,
  ].join('\n');
}

export function serializePagesToDrawioXml(pages: DiagramPage[]): string {
  const modified = '2026-12-19T07:00:00.000Z';
  const body = pages.map(serializePageToDiagramXml).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<mxfile host="app.diagrams.net" modified="${modified}" agent="SIM-GOR Diagram Studio" version="24.7.17" type="device">\n${body}\n</mxfile>\n`;
}
