/* eslint-disable @typescript-eslint/no-explicit-any */
import * as d3 from 'd3'
// Side-effect import: patches selection.prototype.transition/interrupt.
// d3 declares "sideEffects": false, so without this the production build tree-shakes it away.
import 'd3-transition'

/*
 * Port of protoSteadyFlowApp.js to TypeScript for use within Vue.
 * Changes w.r.t. the original:
 *  - d3 is imported as module instead of a global
 *  - jQuery `$(...).length` replaced by `d3.selectAll(...).size()`
 *  - `d3.mouse` (d3 v5) replaced by `d3.pointer` (d3 v7)
 *  - the particle timer is stopped before new particles are drawn
 *  - added `destroy()` to clean up when the Vue component unmounts
 */
export function protoSteadyFlowApp(this: any) {
  const version = 0.2

  let canvas: string = 'body'
  const margin = { top: 0, left: 0, bottom: 10, right: 0 }
  let xScale: d3.ScaleLinear<number, number> = d3.scaleLinear()
  let yScale: d3.ScaleLinear<number, number> = d3.scaleLinear()
  const xlim = [0, 10000]
  const ylim = [-7.5, 5]
  let data: any[] = []
  const xAxisConstructor = d3.axisBottom
  let width = 0
  let height = 0
  let g: any = null
  let data_archive: any[][] = []
  let difference_data: any[] = []

  const line = d3.line<any>()
    .x(function (d) { return xScale(d.x) })
    .y(function (d) { return yScale(d.y) })

  const bedline = d3.line<any>()
    .x(function (d) { return xScale(d.x) })
    .y(function (d) { return yScale(d.b) })

  const area = d3.area<any>()
    .x(function (d) { return xScale(d.x) })
    .y0(function (d) { return yScale(d.y - d.h) })
    .y1(function (d) { return yScale(d.y) })

  let timer: d3.Timer | null = null

  // Flow parameters
  let particleOpacity = 0.4
  let bedslope = 0.0005
  let friction = 0.04 // manning
  const riverlength = 10000 // m
  let uniformwidth = 200 // m
  let downstreamh = 4 // m
  let discharge = 2000 // m3/s
  const nsteps = 200
  const waterlevel: number[] = new Array(nsteps)
  let intervention_extent = [5000, 6000] // x_left - x_right
  let intervention_depth = 0 // change w/r bedlevel
  let intervention_widening = 0 // extra width over intervention (m)

  /* /////////////////////////////////////////////////////////////
  //// Initialisation & general methods
  *///////////////////////////////////////////////////////////////
  this.getVersion = function () {
    return version
  }

  this.getData = function () {
    return data
  }

  this.setCanvas = function (name: string) {
    canvas = name
  }

  this.removeAll = function () {
    d3.select(canvas).select('g').remove()
  }

  this.destroy = function () {
    this.deleteParticles()
    this.removeAll()
    d3.selectAll('div.tooltip').remove()
  }

  this.resize = function () {
    this.updateScales()
    this.updatePaths()
    this.updateAxis()
  }

  this.init = function () {
    console.log('Initialising steadyflowapp')
    this.updateScales()

    d3.select(canvas).append('g')

    g = d3.select(canvas).select('g')
      .style('pointer-events', 'inherit')
      .attr('transform', 'translate(' + 10 + ',' + 10 + ')')

    this.updateScales()
    this.drawAxis()

    // Solve initial situation
    this.solve_flow()
    this.drawWater()
    this.drawLine('waterline', 'SteadyFlowLines waterline', line)
    this.drawLine('bedline', 'SteadyFlowLines bedline', bedline)
    this.drawParticles()
  }

  this.updateScales = function () {
    width = parseFloat(d3.select(canvas).style('width'))
    height = parseFloat(d3.select(canvas).style('height'))

    xScale = d3.scaleLinear().range([margin.left, width - margin.right])
    yScale = d3.scaleLinear().range([height - margin.bottom, margin.top])

    yScale.domain(ylim)
    xScale.domain(xlim)
  }

  /* /////////////////////////////////////////////////////////////
  //// Data methods
  *///////////////////////////////////////////////////////////////
  this.get_bedlevel = function (x: number) {
    if ((x > intervention_extent[0]) && (x < intervention_extent[1])) {
      return -bedslope * x + intervention_depth
    } else {
      return -bedslope * x
    }
  }

  this.build_data = function () {
    data = [{ x: 0, y: waterlevel[0], h: waterlevel[0], b: 0 }]
    const dx = riverlength / nsteps
    for (let i = 1; i < nsteps; i++) {
      const localx = data[i - 1].x + dx
      data.push({
        x: localx,
        y: waterlevel[i],
        h: waterlevel[i] - this.get_bedlevel(localx),
        b: this.get_bedlevel(localx),
      })
    }
  }

  this.solve_flow = function () {
    // Boundary condition
    waterlevel[nsteps - 1] = downstreamh + this.get_bedlevel(riverlength)

    // euler loop
    const dx = riverlength / nsteps
    for (let i = 2; i < nsteps + 1; i++) {
      const localx = riverlength - i * dx
      const hprev = waterlevel[nsteps - i + 1]
      // first-order euler
      const dzdx = Math.min(0, dx * this.belanger(hprev - this.get_bedlevel(localx), localx))
      waterlevel[nsteps - i] = hprev - dzdx
    }
    this.build_data()
  }

  this.get_width = function (x: number) {
    if ((x > intervention_extent[0]) && (x < intervention_extent[1])) {
      return uniformwidth + intervention_widening
    } else {
      return uniformwidth
    }
  }

  this.belanger = function (h: number, x: number) {
    const B = this.get_width(x)
    const A = B * h
    const P = B + 2 * h
    const R = A / P
    const u = discharge / A
    const term1 = 9.81 * bedslope
    const term2 = -9.81 * (u * friction) ** 2 / (R ** (4 / 3))
    const term3 = 9.81 - u ** 2 / h
    return (term1 + term2) / term3
  }

  /* Call this to dynamically change data after figure creation */
  this.redraw = function () {
    this.solve_flow()
    this.build_data()

    this.updateScales()
    this.updateAxis()
    this.drawLine('waterline', '.waterline', line)
    this.drawLine('bedline', '.bedline', bedline)
    this.updateAreas()
    this.deleteParticles()
    this.drawParticles()
  }

  this.updatePaths = function () {
    d3.select('#waterline').data([data]).transition().duration(500).attr('d', line as any)
    d3.select('#bedline').data([data]).transition().duration(500).attr('d', bedline as any)
    this.updateAreas()
  }

  this.updateAreas = function () {
    d3.selectAll('.SteadyFlowAreas')
      .data([data])
      .transition()
      .duration(500)
      .attr('d', area as any)
    d3.select('#area-gradient')
      .transition()
      .duration(500)
      .attr('x1', xScale(0)).attr('y1', yScale(0))
      .attr('x2', xScale(waterlevel[0] * bedslope * 50000)).attr('y2', yScale(waterlevel[0]))
  }

  this.hideFlow = function () {
    d3.select('.SteadyFlowAreas').style('opacity', 0)
    d3.selectAll('.SteadyflowParticle').style('opacity', 0)
    d3.selectAll('.SteadyFlowLines').style('opacity', 0)
    particleOpacity = 0
  }

  this.showFlow = function () {
    d3.select('.SteadyFlowAreas').style('opacity', 1)
    d3.selectAll('.SteadyflowParticle').style('opacity', 1)
    d3.selectAll('.SteadyFlowLines').style('opacity', 1)
    particleOpacity = 0.4
  }

  /* /////////////////////////////////////////////////////////////
  //// Axis methods
  *///////////////////////////////////////////////////////////////
  this.drawAxis = function () {
    d3.select('body').append('div')
      .attr('class', 'tooltip')
      .style('opacity', 0)

    g.append('linearGradient')
      .attr('id', 'area-gradient')
      .attr('gradientUnits', 'userSpaceOnUse')
      .attr('x1', xScale(0)).attr('y1', yScale(0))
      .attr('x2', xScale(170)).attr('y2', yScale(3))
      .selectAll('stop')
      .data([
        { offset: '0%', color: '#0213B4' },
        { offset: '100%', color: '#00B7D2' },
      ])
      .enter().append('stop')
      .attr('offset', function (d: any) { return d.offset })
      .attr('stop-color', function (d: any) { return d.color })

    g.on('mouseover', function () {
      g.selectAll('.crosshair').style('stroke-opacity', '1')
    })

    g.on('mouseleave', function () {
      g.selectAll('.crosshair').style('stroke-opacity', '0')
    })
  }

  this.updateAxis = function () {
    const xticks = Math.round(width / 60)
    const yticks = Math.round(height / 40)

    d3.select<SVGGElement, unknown>('#CompYAxis')
      .transition()
      .duration(400)
      .call(d3.axisLeft(yScale).ticks(yticks) as any)

    d3.select<SVGGElement, unknown>('#CompXAxis')
      .transition()
      .duration(400)
      .call(xAxisConstructor(xScale).ticks(xticks) as any)
  }

  this.updateCrosshairX = function (mouseX: number) {
    if (mouseX >= xScale.domain()[0] && mouseX <= xScale.domain()[1]) {
      g.selectAll('.chx')
        .transition()
        .duration(10)
        .attr('x1', xScale(mouseX))
        .attr('x2', xScale(mouseX))
    }
  }

  this.updateCrosshairY = function (mouseY: number) {
    if (mouseY >= yScale.domain()[0] && mouseY <= yScale.domain()[1]) {
      g.selectAll('.chy')
        .transition()
        .duration(10)
        .attr('y1', yScale(mouseY))
        .attr('y2', yScale(mouseY))
    }
  }

  this.setYLabel = function (label: string) {
    d3.select('#YLabel').text(label)
  }

  this.setXLabel = function (label: string) {
    d3.select('#XLabel').text(label)
  }

  this.setXaxisCallback = function (fnc: (x: number) => void) {
    const self = this
    g.on('mousemove', function (this: any, event: MouseEvent) {
      const [mx, my] = d3.pointer(event, this)
      self.updateCrosshairX(Math.round(xScale.invert(mx)))
      self.updateCrosshairY(yScale.invert(my))
      fnc(Math.round(xScale.invert(mx)))
    })
  }

  /* /////////////////////////////////////////////////////////////
  //// Path (line) methods
  *///////////////////////////////////////////////////////////////
  this.get_velocity_at_h = function (umean: number, h: number, z: number) {
    const ks = 0.004
    return umean * (Math.log(33 * z / h) + Math.log(h / ks)) / Math.log(12 * h / ks)
  }

  this.get_rndvalues = function (min: number, max: number, n: number) {
    const arr: number[] = []
    while (arr.length < n) {
      arr.push(Math.random() * (max - min) + min)
    }
    return arr
  }

  this.drawParticles = function () {
    const funcblevel = this.get_bedlevel
    const funclogu = this.get_velocity_at_h
    const funcrnd = this.get_rndvalues
    const nparticles = 200
    const htol = 0.1
    let particle_depths = this.get_rndvalues(htol, waterlevel[0] - this.get_bedlevel(0), nparticles)
    const particle_locs = this.get_rndvalues(0, riverlength, nparticles)

    for (let i = 0; i < particle_depths.length; i++) {
      const px = particle_locs[i]
      g.append('circle')
        .attr('class', 'SteadyflowParticle')
        .style('opacity', particleOpacity)
        .attr('cx', xScale(px))
        .attr('cy', yScale(particle_depths[i] + funcblevel(px)))
        .attr('r', 1)
    }

    const dt = 500

    timer = d3.interval(function () {
      // Generate new particles at the upstream boundary
      const missing = Math.max(0, nparticles - d3.selectAll('.SteadyflowParticle').size())
      particle_depths = funcrnd(htol, waterlevel[0] + funcblevel(0), missing)

      for (let i = 0; i < particle_depths.length; i++) {
        g.append('circle')
          .attr('class', 'SteadyflowParticle')
          .style('opacity', particleOpacity)
          .attr('cx', xScale(0))
          .attr('cy', yScale(particle_depths[i]))
          .attr('r', 1)
      }

      // Update existing particles
      const umean = 1 // m/s
      const uscale = 200

      d3.selectAll('.SteadyflowParticle')
        .each(function (this: any) {
          const parx = xScale.invert(+d3.select(this).attr('cx'))
          const pary = yScale.invert(+d3.select(this).attr('cy'))
          const parh = pary - funcblevel(parx)
          const pari = Math.floor(parx / (riverlength / nsteps))
          const uz = funclogu(umean, 1, parh)

          if ((parx > riverlength) || (pary < funcblevel(parx)) || !data[pari]) {
            d3.select(this).remove()
          } else {
            const new_x = dt / 1000 * uz * uscale + parx
            // if y is higher than waterlevel, reduce to waterlevel
            const new_y = Math.min(pary + (new_x - parx) * -bedslope, data[pari].y - 0.2)
            d3.select(this)
              .transition()
              .ease(d3.easeLinear)
              .duration(1000)
              .attr('cx', xScale(new_x))
              .attr('cy', yScale(new_y))
          }
        })
    }, dt)
  }

  this.deleteParticles = function () {
    if (timer) timer.stop()
    d3.selectAll('.SteadyflowParticle').interrupt().remove()
  }

  this.drawLine = function (lineid: string, lineclass: string, linefunction: any, otherData?: any[]) {
    const drawdata = typeof otherData == 'undefined' ? data : otherData
    if (d3.select('#' + lineid).empty()) {
      g.append('path')
        .data([drawdata])
        .attr('id', lineid)
        .attr('class', lineclass)
        .style('fill', 'none')
        .transition()
        .duration(500)
        .attr('d', linefunction)
    } else {
      // Line already plotted, update instead
      d3.select('#' + lineid)
        .data([drawdata])
        .transition()
        .duration(500)
        .attr('d', linefunction)
    }
  }

  /* Saves current water-level line to array */
  this.saveLineToArchive = function () {
    data_archive.push(data)
  }

  /* deletes all saved lines from cache and figure */
  this.emptyArchive = function () {
    data_archive = []
    d3.selectAll('.archiveline').remove()
  }

  /* deletes entry i from archive */
  this.deleteFromArchive = function (i: number) {
    data_archive.splice(i, 1)
    d3.selectAll('#archiveline_' + i).remove()
  }

  this.getArchiveLength = function () {
    return data_archive.length
  }

  this.drawArchive = function () {
    for (let i = 0; i < data_archive.length; i++) {
      this.drawLine('archiveline_' + i, 'archiveline', line, data_archive[i])
    }
  }

  this.drawLatestFromArchive = function (lineclass = 'archiveline', lineid?: string) {
    const id = lineid ?? 'archiveline_' + (data_archive.length - 1)
    this.drawLine(id, lineclass, line, data_archive[data_archive.length - 1])
  }

  /* draws difference between two saved lines */
  this.drawEffect = function (a: number, b: number, lineid = 'differenceline') {
    difference_data = []
    for (let i = 0; i < data.length; i++) {
      difference_data.push({
        x: data_archive[a][i].x,
        b: data_archive[a][i].b,
        h: data_archive[a][i].h - data_archive[b][i].h,
        y: (data_archive[a][i].y - data_archive[b][i].y) * 10,
      })
    }
    this.drawLine(lineid, 'differenceline', line, difference_data)
  }

  this.removeEffect = function () {
    difference_data = []
    d3.selectAll('.differenceline').remove()
  }

  this.removeBackwaterTips = function () {
    d3.selectAll('.BackWaterTips').remove()
    d3.selectAll('.BackWaterTipsText').remove()
  }

  this.drawBackwaterTips = function () {
    const tips = [{ x: 7000, label: '1' }, { x: 5000, label: '2' }, { x: 3000, label: '3' }]
    for (const tip of tips) {
      g.append('circle')
        .attr('class', 'BackWaterTips')
        .attr('cx', xScale(tip.x))
        .attr('cy', yScale(2))
        .attr('r', 20)
      g.append('text')
        .attr('class', 'BackWaterTipsText')
        .attr('x', xScale(tip.x))
        .attr('y', yScale(2))
        .text(tip.label)
    }
  }

  /* /////////////////////////////////////////////////////////////
  //// Areas
  *///////////////////////////////////////////////////////////////
  this.drawWater = function () {
    g.append('path')
      .data([data])
      .attr('class', 'SteadyFlowAreas')
      .style('fill', 'url(#area-gradient)')
      .attr('d', area)
  }

  /* /////////////////////////////////////////////////////////////
  //// Interaction
  *///////////////////////////////////////////////////////////////
  this.changeBoundary = function (newValue: number) {
    downstreamh = newValue
    this.redraw()
  }

  this.changeWidth = function (newValue: number) {
    uniformwidth = newValue
    this.redraw()
  }

  this.changeSlope = function (newValue: number) {
    bedslope = newValue
    this.redraw()
  }

  this.changeDischarge = function (newValue: number) {
    discharge = newValue
    this.redraw()
  }

  this.changeInterventionExtent = function (newValues: number[]) {
    intervention_extent = newValues
    this.redraw()
  }

  this.changeInterventionWidening = function (newValue: number) {
    intervention_widening = newValue
    this.redraw()
  }

  this.changeInterventionDepth = function (newValue: number) {
    intervention_depth = newValue
    this.redraw()
  }

  this.changeFriction = function (newValue: number) {
    friction = newValue
    this.redraw()
  }
}
