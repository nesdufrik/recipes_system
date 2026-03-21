import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { CostingResults } from '@/composables/useCosting'
import { format } from 'date-fns'

export interface RecipeExportData {
	recipeName: string
	yieldQuantity: number
	yieldUnit: string
	difficulty: string
	procedureText: string
	imageUrl?: string
	items: Array<{
		name: string
		quantity_used: number
		unit_used: string
		cost_per_base_unit: number
		quantity_in_base_unit: number
	}>
}

export const RecipeExportService = {
	exportToPDF(data: RecipeExportData, costing: CostingResults) {
		const doc = new jsPDF({
			orientation: 'p',
			unit: 'mm',
			format: 'a4',
		})

		const pageWidth = doc.internal.pageSize.width
		const pageHeight = doc.internal.pageSize.height
		const margin = 10 // Reducción de márgenes a 10mm para ganar aún más espacio

		// Paleta de Colores
		const primaryColor: [number, number, number] = [15, 23, 42]
		const secondaryColor: [number, number, number] = [241, 245, 249]
		const darkColor: [number, number, number] = [51, 65, 85]
		const accentColor: [number, number, number] = [59, 130, 246]

		let currentY = margin

		// ==========================================
		// 1. CABECERA
		// ==========================================
		doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2])
		doc.rect(0, 0, pageWidth, 25, 'F')

		// Título principal
		doc.setTextColor(255, 255, 255)
		doc.setFontSize(16)
		doc.setFont('helvetica', 'bold')
		doc.text(data.recipeName.toUpperCase(), margin, 12)

		// Subtítulo
		doc.setFontSize(9)
		doc.setFont('helvetica', 'normal')
		doc.setTextColor(148, 163, 184)
		doc.text('FICHA DE COSTOS Y ESTANDARIZACIÓN', margin, 18)

		// Meta Info derecha
		doc.setTextColor(255, 255, 255)
		doc.setFontSize(9)
		doc.setFont('helvetica', 'normal')
		const dateStr = format(new Date(), 'dd/MM/yyyy')
		doc.text(`Fecha: ${dateStr}`, pageWidth - margin, 10, { align: 'right' })
		doc.text(
			`Rinde: ${data.yieldQuantity} ${data.yieldUnit}`,
			pageWidth - margin,
			14,
			{ align: 'right' },
		)
		doc.text(`Dificultad: ${data.difficulty}`, pageWidth - margin, 18, {
			align: 'right',
		})

		currentY = 36

		// ==========================================
		// DISEÑO EN 2 COLUMNAS (Side by Side)
		// ==========================================
		const splitX = pageWidth * 0.75 // 75% width for left column
		const formatMoney = (val: number) => Number(val).toFixed(2)

		// --- COLUMNA IZQUIERDA: INGREDIENTES ---
		doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2])
		doc.setFontSize(10)
		doc.setFont('helvetica', 'bold')
		doc.text('CONVERSIONES', margin, currentY)

		let sumCostoTotal = 0
		const itemsBody = data.items.map((item) => {
			const rowCost = item.quantity_in_base_unit * item.cost_per_base_unit
			sumCostoTotal += rowCost

			return [
				item.name,
				formatMoney(item.quantity_used),
				item.unit_used,
				formatMoney(rowCost),
			]
		})

		autoTable(doc, {
			startY: currentY + 4,
			margin: { left: margin, right: pageWidth - splitX + 4 },
			head: [
				[
					{
						content: 'Ingredientes',
						rowSpan: 1,
						styles: { halign: 'center', valign: 'middle' },
					},
					{
						content: 'Cantidad',
						rowSpan: 1,
						styles: { halign: 'center', valign: 'middle' },
					},
					{
						content: 'Unidad de medida',
						rowSpan: 1,
						styles: { halign: 'center', valign: 'middle' },
					},
					{
						content: 'Costo\nTotal',
						rowSpan: 1,
						styles: { halign: 'center', valign: 'middle' },
					},
				],
			],
			body: itemsBody,
			theme: 'grid',
			headStyles: {
				fillColor: secondaryColor,
				textColor: primaryColor,
				fontStyle: 'bold',
				lineColor: [226, 232, 240],
			},
			styles: {
				fontSize: 9,
				cellPadding: 2,
				textColor: darkColor,
				lineColor: [226, 232, 240],
			},
			columnStyles: {
				0: { fontStyle: 'bold', cellWidth: 'auto' },
				1: { halign: 'center', cellWidth: 20 },
				2: { halign: 'center', cellWidth: 29 },
				3: {
					halign: 'right',
					fontStyle: 'bold',
					textColor: primaryColor,
					cellWidth: 15,
				},
			},
			foot: [
				[
					{
						content: `TOTAL MATERIA PRIMA $${formatMoney(sumCostoTotal)}`,
						colSpan: 8,
						styles: { halign: 'right' },
					},
				],
			],
			footStyles: {
				fillColor: [255, 255, 255],
				textColor: primaryColor,
				fontStyle: 'bold',
				halign: 'right',
			},
		})

		const leftFinalY = (doc as any).lastAutoTable.finalY

		// --- COLUMNA DERECHA: FINANZAS ---
		doc.setFontSize(10)
		doc.text('COSTOS DE PRODUCCIÓN', splitX + 2, currentY)

		const costingBody = [
			[`Costo Materia Prima (CTMP)\n$${formatMoney(costing.ctmp)}`],
			[`Margen Error / Variabilidad\n$${formatMoney(costing.marginError)}`],
			[`SUBTOTAL 1\n$${formatMoney(costing.subtotal1)}`],
			[`Costos Fijos / Gasto\n$${formatMoney(costing.fixedCosts)}`],
			[`COSTO PRODUCCIÓN\n$${formatMoney(costing.productionCost)}`],
			[`Costo Mano de Obra\n$${formatMoney(costing.laborCost)}`],
			[`SUBTOTAL PRECIO VENTA\n$${formatMoney(costing.subtotalSellingPrice)}`],
			[`Depreciación de Equipos\n$${formatMoney(costing.depreciation)}`],
			[`Utilidad Esperada\n$${formatMoney(costing.profit)}`],
			[`PRECIO SUGERIDO\n$${formatMoney(costing.suggestedPriceNoTax)}`],
			[
				`PVP UNITARIO (Rinde ${data.yieldQuantity})\n$${formatMoney(costing.unitPrice)}`,
			],
			[`Impuestos (IVA / IT)\n$${formatMoney(costing.tax)}`],
		]

		autoTable(doc, {
			startY: currentY + 4,
			margin: { left: splitX + 2, right: margin },
			body: costingBody,
			theme: 'plain',
			styles: {
				fontSize: 8,
				cellPadding: 1,
				textColor: darkColor,
			},
			willDrawCell: function (data: any) {
				const rowIndex = data.row.index
				if ([2, 4, 6, 9, 10].includes(rowIndex)) {
					doc.setFillColor(
						secondaryColor[0],
						secondaryColor[1],
						secondaryColor[2],
					)
					doc.rect(
						data.cell.x,
						data.cell.y,
						data.cell.width,
						data.cell.height,
						'F',
					)
					doc.setFont('helvetica', 'bold')
					doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2])
				}
				doc.setDrawColor(226, 232, 240)
				doc.setLineWidth(0.1)
				doc.line(
					data.cell.x,
					data.cell.y + data.cell.height,
					data.cell.x + data.cell.width,
					data.cell.y + data.cell.height,
				)
			},
		})

		const rightFinalY = (doc as any).lastAutoTable.finalY

		// CAJA DE PVP FINAL DESTACADA
		const pvpY = rightFinalY + 2
		doc.setFillColor(accentColor[0], accentColor[1], accentColor[2])
		doc.rect(splitX + 2, pvpY, pageWidth - splitX - margin - 2, 10, 'F')

		doc.setTextColor(255, 255, 255)
		doc.setFontSize(8)
		doc.setFont('helvetica', 'normal')
		doc.text('PVP FINAL:', splitX + 4, pvpY + 4)
		doc.setFontSize(9)
		doc.setFont('helvetica', 'bold')
		doc.text(`$${formatMoney(costing.finalPvp)}`, splitX + 4, pvpY + 8)

		currentY = Math.max(leftFinalY, pvpY + 14)

		// ==========================================
		// 3. PROCEDIMIENTO Y PREPARACIÓN (Filas Abajo)
		// ==========================================
		if (currentY > pageHeight - 50) {
			doc.addPage()
			currentY = margin
		}

		doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2])
		doc.setFontSize(10)
		doc.setFont('helvetica', 'bold')
		doc.text('PREPARACIÓN PASO A PASO', margin, currentY)
		currentY += 2

		doc.setFontSize(10)
		doc.setFont('helvetica', 'normal')
		doc.setTextColor(darkColor[0], darkColor[1], darkColor[2])

		const procedureText =
			data.procedureText || 'Sin procedimiento detallado registrado.'

		autoTable(doc, {
			startY: currentY,
			margin: { left: margin, right: margin },
			body: [[procedureText]],
			theme: 'plain',
			styles: {
				fontSize: 9,
				font: 'helvetica',
				fontStyle: 'normal',
				textColor: darkColor,
				fillColor: secondaryColor,
				cellPadding: 2,
			},
			columnStyles: {
				0: { cellWidth: 'auto' },
			},
		})

		// ==========================================
		// PIE DE PÁGINA COMÚN
		// ==========================================
		const pageCount = (doc as any).internal.getNumberOfPages()
		for (let i = 1; i <= pageCount; i++) {
			doc.setPage(i)
			doc.setFontSize(8)
			doc.setTextColor(148, 163, 184)
			doc.text(
				`Documento Confidencial - Sistema de Control de Costos Gastronómicos | Página ${i} de ${pageCount}`,
				pageWidth / 2,
				pageHeight - 8,
				{ align: 'center' },
			)
		}

		doc.save(
			`FICHA_COSTOS_${data.recipeName.replace(/\s+/g, '_').toUpperCase()}.pdf`,
		)
	},
}
