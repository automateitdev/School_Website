<template>
	<div ref="fitEl" class="combined-fit">
	<div ref="sheetEl" class="combined-sheet" :style="{ zoom: zoom, '--print-zoom': printZoom }">
		<img v-if="inst.logo" :src="inst.logo" alt="" class="watermark" />

		<header class="cs-header">
			<div class="cs-logo">
				<img v-if="inst.logo" :src="inst.logo" alt="Logo" />
			</div>
			<div class="cs-institute">
				<div class="cs-name">{{ inst.name }}</div>
				<div v-if="inst.address" class="cs-address">{{ inst.address }}</div>
				<div class="cs-pill">Combined Mark Sheet</div>
			</div>
			<div class="cs-photo">
				<img v-if="student.photo" :src="student.photo" alt="Student Photo" />
			</div>
			<table v-if="gradeScale.length" class="cs-grades">
				<thead><tr><th>Grade</th><th>Point</th><th>Range</th></tr></thead>
				<tbody>
					<tr v-for="(g, i) in gradeScale" :key="i"><td>{{ g.grade }}</td><td>{{ g.point }}</td><td>{{ g.range }}</td></tr>
				</tbody>
			</table>
		</header>

		<div class="cs-info">
			<div><b>Student Name:</b> {{ student.name }}</div>
			<div><b>Class-Shift-Section:</b> {{ t.student?.class_shift_section }}</div>
			<div><b>Student ID:</b> {{ student.student_id }}</div>
			<div><b>Group:</b> {{ student.group || 'N/A' }}</div>
			<div><b>Roll Number:</b> {{ student.roll }}</div>
			<div><b>Combined Exam:</b> {{ examName }}</div>
		</div>

		<div class="cs-bar">Combined Marks Table (per exam)</div>
		<table class="cs-marks" :class="{ wide: model.totalCols >= 12, 'very-wide': model.totalCols >= 18 }">
			<thead>
				<tr>
					<th rowspan="2" class="subject-col">Name of Subjects</th>
					<th v-for="pe in model.peList" :key="pe.exam_id" :colspan="model.grpCols">{{ pe.exam_name || `Exam ${pe.sequence}` }}</th>
					<th v-if="!model.manyExams" :colspan="model.grandGrpCols">Grand Final</th>
				</tr>
				<tr>
					<template v-for="pe in model.peList" :key="'h' + pe.exam_id">
						<th class="small-head">Full<br />Marks</th>
						<th v-for="c in model.codes" :key="c">{{ c }}</th>
						<th>Total<br />Marks</th>
						<th>Letter<br />Grade</th>
					</template>
					<template v-if="!model.manyExams">
						<th v-for="c in model.codes" :key="'g' + c">{{ c }}</th>
						<th>Total<br />Marks</th>
						<th>Letter<br />Grade</th>
					</template>
				</tr>
			</thead>
			<tbody>
				<tr v-for="(cells, r) in model.bodyRows" :key="r">
					<td v-for="(cell, c) in cells" :key="c" :colspan="cell.colspan" :rowspan="cell.rowspan" :class="cell.cls">{{ cell.content }}</td>
				</tr>
			</tbody>
		</table>

		<div class="cs-middle">
			<div class="cs-breakdown">
				<div class="cs-bar">Exam-wise Breakdown</div>
				<table class="cs-table">
					<thead>
						<tr>
							<th>Exam Name</th>
							<th>Total<br />Marks</th>
							<th>Letter<br />Grade</th>
							<th>Grade Point</th>
							<th v-for="p in positionHeads" :key="p">{{ p }}</th>
							<th>Result Status</th>
							<th>Without 4th</th>
							<th>Failed Subject(s)</th>
							<th>Working Days</th>
							<th>Total Present</th>
							<th>Total Absent</th>
						</tr>
					</thead>
					<tbody>
						<tr v-for="(cells, r) in breakdownRows" :key="r" :class="{ bold: r === breakdownRows.length - 1 }">
							<td v-for="(cell, c) in cells" :key="c" :class="cell.cls">{{ cell.content }}</td>
						</tr>
					</tbody>
				</table>
				<div class="cs-bottom">
					<table class="cs-box">
						<thead><tr><th colspan="4">Remarks</th></tr></thead>
						<tbody>
							<tr v-for="(r, i) in remarkRows" :key="i"><td>{{ r[0] }}</td><td class="tick"></td><td>{{ r[1] }}</td><td class="tick"></td></tr>
						</tbody>
					</table>
					<table class="cs-box">
						<thead><tr><th colspan="2">Co-Curricular Activities</th></tr></thead>
						<tbody>
							<tr v-for="c in CO_CURRICULAR" :key="c"><td>{{ c }}</td><td class="co-mark"></td></tr>
						</tbody>
					</table>
				</div>
			</div>
			<div class="cs-strip">
				<div class="cs-comments"><b>Comments:</b><div>{{ gradeComment }}</div></div>
				<div class="cs-qr">
					<template v-if="qrSrc">
						<div class="qr-caption">DIGITAL VERIFICATION</div>
						<img :src="qrSrc" alt="QR code" />
						<div class="qr-caption dark">Scan for Digital Result</div>
					</template>
				</div>
			</div>
		</div>

		<div class="cs-signatures">
			<div class="sig">Class Teacher</div>
			<div class="sig">Principal/Headmaster</div>
		</div>

		<div class="cs-footer">
			<span>Powered By: {{ t.powered_by }}</span>
			<span>Date of Publication of Result : {{ publishDate }}</span>
		</div>
	</div>
	</div>
</template>

<script setup>
	// The institute portal's default Combined Mark Sheet
	// (combined-exam/report/exam-layout/mark-sheet.vue), drawn as HTML.
	import { computed, onBeforeUnmount, onMounted, ref, watchEffect } from "vue";
	import QRCode from "qrcode";

	const props = defineProps({
		transcript: { type: Object, required: true },
		student: { type: Object, required: true },
		examName: { type: String, default: "" },
	});

	const CO_CURRICULAR = ["Sports", "Cultural Function", "Scout/BNCC", "Math Olympiad"];
	const MERIT_FIELDS = {
		"Class Wise": "class_position",
		"Section Wise": "section_position",
		"Group Wise": "group_position",
		"Shift Wise": "shift_position",
		"Gender Wise": "gender_position",
		"Religion Wise": "religion_position",
		"Shift & Group Wise": "shift_group_merit_position",
	};

	const t = computed(() => props.transcript);
	const s = computed(() => t.value.row || {});
	const inst = computed(() => t.value.institute || {});
	const grades = computed(() => t.value.exam_grade || []);

	const fmt = (v) => {
		if (v === null || v === undefined || v === "") return "";
		const n = Number(v);
		if (Number.isNaN(n)) return v;
		return Number.isInteger(n) ? n : n.toFixed(2);
	};
	const gpaFmt = (v) => (v === null || v === undefined || v === "" ? "-" : Number(v).toFixed(2));
	const isFailGrade = (grade, point) =>
		String(grade ?? "").toUpperCase() === "F" || (point !== "" && point != null && point !== "-" && Number(point) === 0);
	const isFailStatus = (status) => /fail/i.test(String(status ?? ""));
	const cell = (content, cls = "", extra = {}) => ({ content, cls, ...extra });
	// Any grade cell reading F (or point 0), and any cell reading Fail, prints red and bold.
	const gradeCell = (content, grade = content, point = null, cls = "") =>
		cell(content, [cls, isFailGrade(grade, point) || isFailStatus(content) ? "fail" : ""].filter(Boolean).join(" "));

	const gradeScale = computed(() =>
		grades.value
			.slice()
			.sort((a, b) => parseFloat(b.from_mark) - parseFloat(a.from_mark))
			.map((g) => ({
				grade: g.grade,
				point: gpaFmt(g.grade_point),
				range: `${Math.round(parseFloat(g.from_mark))}-${Math.round(parseFloat(g.to_mark))}`,
			}))
	);

	const gradeFromGpa = (gpa, resultStatus) => {
		if (isFailStatus(resultStatus)) return "F";
		const g = Number(gpa);
		if (Number.isNaN(g)) return "N/A";
		const scale = grades.value.slice().sort((a, b) => Number(b.grade_point) - Number(a.grade_point));
		return scale.find((r) => g >= Number(r.grade_point))?.grade ?? scale.at(-1)?.grade ?? "N/A";
	};

	// The portal page's table row for this student.
	const row = computed(() => {
		const r = s.value;
		const gpa = r.gpa_with_optional ?? r.gpa_without_optional ?? 0;
		return {
			total_mark: r.total_mark_with_optional ?? r.total_mark_without_optional ?? 0,
			gpa,
			letter_grade: r.letter_grade_with_optional ?? r.letter_grade ?? gradeFromGpa(gpa, r.result_status),
			result_status: r.result_status ?? "N/A",
			failed_count: r.failed_subject_count ?? 0,
			merit_position: r.merit_info?.class_position ?? r.merit_info?.section_position ?? r.merit_position ?? "-",
		};
	});

	// Subject order from Subject Setup serials; subjects without one go last.
	const subjectSerials = computed(
		() =>
			new Map(
				(t.value.subject_config || [])
					.filter((c) => Number(c.serial_no) > 0)
					.map((c) => [Number(c.institute_subject_id), Number(c.serial_no)])
			)
	);
	const serialOf = (subjectId) => subjectSerials.value.get(Number(subjectId)) ?? Number.MAX_SAFE_INTEGER;
	const bySubjectSerial = (a, b) => serialOf(a.subject_id) - serialOf(b.subject_id);
	const fullMarkMap = computed(() => Object.fromEntries((t.value.full_marks || []).map((x) => [x.subject_id, x.full_mark])));

	const resolvePeSub = (peRes, topSub) => {
		const subs = peRes?.subjects || [];
		return topSub.is_combined
			? subs.find((x) => x.is_combined && Number(x.combined_id) === Number(topSub.combined_id))
			: subs.find((x) => !x.is_combined && Number(x.subject_id) === Number(topSub.subject_id));
	};
	const codeVal = (peSub, code) => {
		if (!peSub) return "-";
		const src = peSub.is_combined ? peSub.combined_part_totals : peSub.part_marks;
		const v = src?.[code];
		return v === undefined || v === null ? "-" : fmt(v);
	};
	const peSubTotal = (peSub) => (peSub ? fmt(peSub.final_mark ?? peSub.total_marks ?? "") : "-");
	const peSubGrade = (peSub) => (peSub ? (peSub.is_combined ? peSub.combined_grade : peSub.grade) ?? "-" : "-");
	const partFullMark = (subjectId, peSub) => {
		const part = peSub?.parts?.find((x) => Number(x.subject_id) === Number(subjectId));
		return Number(part?.exam_mark) || Number(fullMarkMap.value[subjectId]) || 0;
	};
	const examFullMark = (topSub, pe) => {
		const peSub = resolvePeSub(pe?.result, topSub);
		if (topSub.is_combined) {
			const parts = topSub.parts?.length ? topSub.parts : peSub?.parts || [];
			if (parts.length) return parts.reduce((sum, p) => sum + partFullMark(p.subject_id, peSub), 0);
		}
		return Number(peSub?.total_max_mark) || Number(fullMarkMap.value[topSub.subject_id]) || 0;
	};

	const peList = computed(() =>
		Array.isArray(s.value.per_exam_results) ? [...s.value.per_exam_results].sort((a, b) => (a.sequence || 0) - (b.sequence || 0)) : []
	);

	// Exam-code columns (CQ, MCQ ...) in code_title order, only those with a mark.
	const partColumns = computed(() => {
		const used = new Set();
		const collect = (marks) => {
			if (!marks || typeof marks !== "object") return;
			Object.entries(marks).forEach(([code, value]) => {
				if (value !== undefined && value !== null && value !== "") used.add(code);
			});
		};
		const scan = (subjects) =>
			(subjects || []).forEach((sub) => {
				collect(sub.part_marks);
				collect(sub.combined_part_totals);
				(sub.parts || []).forEach((p) => collect(p.part_marks));
			});
		scan(s.value.subjects);
		peList.value.forEach((pe) => scan(pe.result?.subjects));
		return (t.value.exam_codes || [])
			.map((c) => ({ code: c.exam_code, serial: parseInt(/(\d+)/.exec(c.code_title || "")?.[1] ?? "999", 10) }))
			.sort((a, b) => a.serial - b.serial)
			.map((c) => c.code)
			.filter((code) => used.has(code));
	});

	// The marks table: header groups and body rows, as the portal's buildCombinedMarksModel.
	const model = computed(() => {
		const sv = s.value;
		const pes = peList.value;
		const manyExams = pes.length > 3;
		const codes = pes.length <= 3 ? (partColumns.value.length ? partColumns.value : ["Mark"]) : [];
		const topSubs = Array.isArray(sv.subjects) ? sv.subjects : [];
		const grpCols = codes.length + 3;
		const grandGrpCols = codes.length + 2;
		const totalCols = 1 + pes.length * grpCols + (manyExams ? 0 : grandGrpCols);

		const optionalPeSubs = new Map();
		pes.forEach((pe) =>
			(pe.result?.subjects || []).forEach((x) => {
				if (x.is_optional && !x.is_combined && !optionalPeSubs.has(Number(x.subject_id))) optionalPeSubs.set(Number(x.subject_id), x);
			})
		);
		const optionalIds = new Set(optionalPeSubs.keys());
		const hasOptional = optionalIds.size > 0;
		const coNames = [...new Set(pes.flatMap((pe) => (pe.result?.cocurricular || []).map((c) => c.assessment_name)))];
		const hasAttendance = pes.some((pe) => Number(pe.result?.assessment_attendance_mark) > 0 || !!pe.result?.assessment_attendance);

		const subjectRow = (sub, { isOpt, proxy } = {}) => {
			const base = sub.is_combined ? sub.combined_name : sub.subject_name;
			const target = proxy || sub;
			const cells = [cell(isOpt ? `${base} (4th Subject)` : base, "left")];
			pes.forEach((pe) => {
				const peSub = resolvePeSub(pe.result, target);
				cells.push(cell(fmt(examFullMark(target, pe) || "")));
				codes.forEach((c) => cells.push(cell(codeVal(peSub, c))));
				cells.push(cell(peSubTotal(peSub)));
				cells.push(gradeCell(peSubGrade(peSub)));
			});
			if (!manyExams) {
				if (proxy) {
					codes.forEach(() => cells.push(cell("-")));
					cells.push(cell("-"), cell("-"));
				} else {
					codes.forEach((c) => cells.push(cell(codeVal(sub, c))));
					cells.push(cell(fmt(sub.final_mark ?? "")));
					cells.push(gradeCell((sub.is_combined ? sub.combined_grade : sub.grade) ?? "-"));
				}
			}
			return cells;
		};

		const combinedParts = (sub) => {
			if (Array.isArray(sub.parts) && sub.parts.length) {
				return sub.parts.map((p) => ({ subject_id: Number(p.subject_id), subject_name: p.subject_name })).sort(bySubjectSerial);
			}
			const seen = new Map();
			pes.forEach((pe) =>
				(resolvePeSub(pe.result, sub)?.parts || []).forEach((p) => {
					const id = Number(p.subject_id);
					if (!seen.has(id)) seen.set(id, { subject_id: id, subject_name: p.subject_name });
				})
			);
			return [...seen.values()].sort(bySubjectSerial);
		};

		// One row per paper of a combined subject; its grade is one cell spanning the papers.
		const partRow = (sub, part, partIndex, partCount) => {
			const cells = [cell(sub.combined_name ? `${part.subject_name} (${sub.combined_name})` : part.subject_name, "left")];
			const findPart = (subject) => (subject?.parts || []).find((x) => Number(x.subject_id) === Number(part.subject_id));
			const pushMarks = (p, grade) => {
				codes.forEach((c) => cells.push(cell(p?.part_marks?.[c] != null ? fmt(p.part_marks[c]) : "-")));
				cells.push(cell(fmt(p?.final_mark ?? "-")));
				if (partIndex > 0) return;
				cells.push(gradeCell(grade, grade, null, "bold"));
				cells[cells.length - 1].rowspan = partCount;
			};
			pes.forEach((pe) => {
				const peSub = resolvePeSub(pe.result, sub);
				cells.push(cell(fmt(partFullMark(part.subject_id, peSub) || "")));
				pushMarks(findPart(peSub), peSubGrade(peSub));
			});
			if (!manyExams) pushMarks(findPart(sub), sub.combined_grade ?? "-");
			return cells;
		};

		const topSerial = (sub) =>
			sub.is_combined ? Math.min(Number.MAX_SAFE_INTEGER, ...combinedParts(sub).map((p) => serialOf(p.subject_id))) : serialOf(sub.subject_id);
		const isUncountableSub = (sub) => sub.is_uncountable === true || pes.some((pe) => resolvePeSub(pe.result, sub)?.is_uncountable === true);
		const regularRows = [];
		const optionalRows = [];
		const uncountableRows = [];
		let uncountableSum = 0;
		let countableSum = 0;
		[...topSubs]
			.sort((a, b) => topSerial(a) - topSerial(b))
			.forEach((sub) => {
				const uncountable = isUncountableSub(sub);
				const isOptSub = !sub.is_combined && optionalIds.has(Number(sub.subject_id));
				const mark = Number(sub.final_mark ?? sub.total_marks) || 0;
				if (uncountable) uncountableSum += mark;
				else if (!isOptSub) countableSum += mark;
				if (sub.is_combined) {
					const parts = combinedParts(sub);
					if (parts.length) {
						parts.forEach((p, i) => (uncountable ? uncountableRows : regularRows).push(partRow(sub, p, i, parts.length)));
						return;
					}
				}
				if (uncountable) {
					uncountableRows.push(subjectRow(sub, { isOpt: false }));
					return;
				}
				(isOptSub ? optionalRows : regularRows).push(subjectRow(sub, { isOpt: isOptSub }));
			});
		const renderedIds = new Set(topSubs.filter((x) => !x.is_combined).map((x) => Number(x.subject_id)));
		[...optionalPeSubs]
			.sort(([a], [b]) => serialOf(a) - serialOf(b))
			.forEach(([id, peSubRef]) => {
				if (renderedIds.has(id)) return;
				optionalRows.push(
					subjectRow({ subject_name: peSubRef.subject_name || "Optional Subject", is_combined: false }, { isOpt: true, proxy: { subject_id: id, is_combined: false } })
				);
			});

		const regularSubs = topSubs.filter((sub) => sub.is_combined || !optionalIds.has(Number(sub.subject_id)));
		const optionalSubs = [...optionalIds].map((id) => ({ subject_id: id, is_combined: false }));
		const examFullTotal = (subs, pe) => subs.reduce((sum, sub) => sum + examFullMark(sub, pe), 0);
		const regularFull = (pe) => fmt(examFullTotal(regularSubs, pe) || "");
		const allFull = (pe) => fmt(examFullTotal([...regularSubs, ...optionalSubs], pe) || "");

		const optionalMarksSum = topSubs
			.filter((x) => !x.is_combined && optionalIds.has(Number(x.subject_id)))
			.reduce((acc, x) => acc + (Number(x.final_mark ?? x.total_marks) || 0), 0);
		const rawGrandWithoutOptional =
			hasOptional && optionalMarksSum > 0 && sv.total_mark_with_optional != null
				? Number(sv.total_mark_with_optional) - optionalMarksSum
				: sv.total_mark_without_optional;
		const dropUncountable = (total, extra = 0) => {
			if (!(uncountableSum > 0) || total == null || total === "") return total;
			const n = Number(total);
			return Math.abs(n - (countableSum + extra + uncountableSum)) < 0.01 ? n - uncountableSum : total;
		};
		const grandWithoutOptional = dropUncountable(rawGrandWithoutOptional);
		const grandTotal = dropUncountable(row.value.total_mark, optionalMarksSum);

		const titleRow = (label) => [cell(label, "left bold title", { colspan: totalCols })];
		const spanRow = (label, examVal, grandVal, fill, grandGrade = "", examFull = null, examGrade = null) => {
			const st = `bold ${fill}`;
			const cells = [cell(label, `left small ${st}`)];
			pes.forEach((pe) => {
				cells.push(cell(examFull ? examFull(pe) : "", st));
				codes.forEach(() => cells.push(cell("", st)));
				cells.push(cell(examVal(pe), st));
				const g = examGrade ? examGrade(pe) : "";
				cells.push(gradeCell(g, g, null, st));
			});
			if (!manyExams) {
				codes.forEach(() => cells.push(cell("", st)));
				cells.push(cell(grandVal, st));
				cells.push(gradeCell(grandGrade, grandGrade, null, st));
			}
			return cells;
		};

		const bodyRows = [...regularRows];
		const examLetterGrade = (pe) => pe.result?.letter_grade_with_optional ?? pe.result?.letter_grade_without_optional ?? pe.result?.letter_grade ?? "";
		const examGradeWithout = (pe) => pe.result?.letter_grade_without_optional ?? "";
		const examTotal = (pe) => fmt(pe.result?.total_mark_with_optional ?? pe.result?.total_mark_without_optional ?? "");
		if (hasOptional) {
			bodyRows.push(spanRow("Total Marks", (pe) => fmt(pe.result?.total_mark_without_optional ?? ""), fmt(grandWithoutOptional ?? ""), "fill-total", sv.letter_grade_without_optional ?? "", regularFull, examGradeWithout));
			bodyRows.push(...optionalRows);
			bodyRows.push(spanRow("Total Marks (With 4th Subject)", examTotal, fmt(grandTotal), "fill-yellow", row.value.letter_grade, allFull, examLetterGrade));
		} else {
			bodyRows.push(spanRow("Grand Total", examTotal, fmt(grandTotal), "fill-yellow", row.value.letter_grade, regularFull, examLetterGrade));
		}
		if (uncountableRows.length) {
			bodyRows.push(titleRow("Uncountable Subjects"));
			bodyRows.push(...uncountableRows);
		}
		if (hasAttendance || coNames.length) {
			bodyRows.push(titleRow("Additional Assessment"));
			if (hasAttendance) {
				const attFull = pes.map((pe) => Number(pe.result?.assessment_attendance?.full_mark)).find((n) => n > 0);
				bodyRows.push(
					spanRow(
						attFull ? `Attendance (out of ${fmt(attFull)})` : "Attendance",
						(pe) => fmt(pe.result?.assessment_attendance?.obtained_mark ?? pe.result?.assessment_attendance_mark ?? ""),
						fmt(sv.assessment_attendance?.obtained_mark ?? sv.assessment_attendance_mark ?? ""),
						"fill-blue"
					)
				);
			}
			coNames.forEach((name) => {
				const coFull = pes.flatMap((pe) => pe.result?.cocurricular || []).find((c) => c.assessment_name === name)?.assessment_mark;
				bodyRows.push(
					spanRow(
						coFull ? `${name} (out of ${fmt(coFull)})` : name,
						(pe) => {
							const c = (pe.result?.cocurricular || []).find((x) => x.assessment_name === name);
							return c ? fmt(c.obtained_mark) : "";
						},
						fmt((sv.cocurricular || []).find((x) => x.assessment_name === name)?.obtained_mark ?? ""),
						"fill-blue"
					)
				);
			});
			bodyRows.push(
				spanRow(
					"Total Marks (With Additional Assessment)",
					examWithAdditional,
					sv.total_mark_with_additional_assessment != null ? fmt(sv.total_mark_with_additional_assessment) : fmt(grandTotal),
					"fill-yellow"
				)
			);
		}

		return { peList: pes, codes, grpCols, grandGrpCols, totalCols, manyExams, bodyRows, grandWithoutOptional, grandTotal };
	});

	// One exam's total with its additional assessment, from wherever the API reports it.
	function examWithAdditional(pe) {
		if (pe.result?.total_mark_with_additional_assessment != null) return fmt(pe.result.total_mark_with_additional_assessment);
		if (pe.total_mark_with_additional_assessment != null) return fmt(pe.total_mark_with_additional_assessment);
		const st = (s.value.semester_totals || []).find((x) => Number(x.exam_id) === Number(pe.exam_id));
		if (st?.total_mark_with_additional_assessment != null) return fmt(st.total_mark_with_additional_assessment);
		return fmt(
			Number(pe.result?.total_mark_with_optional ?? pe.result?.total_mark_without_optional ?? 0) +
				Number(pe.result?.assessment_attendance_mark || 0) +
				Number(pe.result?.cocurricular_mark || 0)
		);
	}

	// Merit types set in the exam config, else one generic class position column.
	const meritTypes = computed(() => {
		const cfg = t.value.exam_config || {};
		return [cfg.first_merit_position, cfg.second_merit_position].filter((type, i, arr) => type && arr.indexOf(type) === i);
	});
	const positionHeads = computed(() => (meritTypes.value.length ? meritTypes.value : ["Class Position"]));

	const breakdownRows = computed(() => {
		const sv = s.value;
		const types = meritTypes.value.length ? meritTypes.value : ["Class Wise"];
		const examTotalWithAdditional = (pe) => {
			const p = pe.result || {};
			const st = (sv.semester_totals || []).find((x) => Number(x.exam_id) === Number(pe.exam_id));
			return p.total_mark_with_additional_assessment ?? pe.total_mark_with_additional_assessment ?? st?.total_mark_with_additional_assessment ?? p.total_mark_with_optional ?? p.total_mark_without_optional;
		};
		const rows = model.value.peList.map((pe) => {
			const p = pe.result || {};
			const gpa = p.gpa_with_optional ?? p.gpa_without_optional;
			return [
				cell(pe.exam_name || `Exam ${pe.sequence}`),
				cell(fmt(examTotalWithAdditional(pe))),
				gradeCell(p.letter_grade_with_optional ?? "-"),
				gradeCell(gpaFmt(gpa), p.letter_grade_with_optional, gpa),
				...types.map((type) => cell(isFailStatus(p.result_status) ? "-" : String(pe.merit_info?.[MERIT_FIELDS[type]] ?? "-"))),
				gradeCell(p.result_status ?? "-"),
				cell(fmt(p.total_mark_without_optional)),
				cell(String(p.failed_subject_count ?? 0)),
				cell(String(pe.attendance_count?.total_working_days ?? "")),
				cell(String(pe.attendance_count?.total_present_days ?? "")),
				cell(String(pe.attendance_count?.total_absent_days ?? "")),
			];
		});
		const r = row.value;
		const finalFailed = isFailStatus(r.result_status);
		const att = sv.attendance_count || {};
		rows.push([
			cell("GRAND FINAL"),
			cell(fmt(sv.total_mark_with_additional_assessment ?? model.value.grandTotal)),
			gradeCell(r.letter_grade),
			gradeCell(gpaFmt(r.gpa), r.letter_grade, r.gpa),
			...(meritTypes.value.length
				? meritTypes.value.map((type) => cell(finalFailed ? "-" : String(sv.merit_info?.[MERIT_FIELDS[type]] ?? "-")))
				: [cell(finalFailed ? "-" : String(r.merit_position ?? "-"))]),
			gradeCell(r.result_status),
			cell(fmt(model.value.grandWithoutOptional)),
			cell(String(r.failed_count ?? 0)),
			cell(String(att.total_working_days ?? "")),
			cell(String(att.total_present_days ?? "")),
			cell(String(att.total_absent_days ?? "")),
		]);
		return rows;
	});

	const gradeComment = computed(
		() => grades.value.find((g) => g.grade === (s.value.letter_grade_with_optional ?? row.value.letter_grade))?.comment || ""
	);
	const remarkRows = computed(() => {
		const labels = grades.value.map((g) => g.result_status || g.comment || "").filter(Boolean);
		return [0, 1, 2, 3].map((i) => [labels[i] || "", labels[i + 4] || ""]);
	});

	// dd/mm/yyyy of the publish date set in Combined Result Date Setup.
	const publishDate = computed(() => {
		const date = t.value.publish_date ? new Date(String(t.value.publish_date).replace(" ", "T")) : null;
		return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString("en-GB") : "";
	});

	// On screen the landscape sheet shrinks to fit the page column. On paper it
	// prints at full width, shrunk only when it is taller than one landscape A4
	// page (210mm less 6mm margins is 748px at 96px per inch). Chromium's print
	// layout needs some room beyond the measured height, or it adds a blank
	// second page, so the target is lower than that.
	const SHEET_WIDTH = 1060;
	const PAGE_HEIGHT = 700;
	const fitEl = ref(null);
	const sheetEl = ref(null);
	const zoom = ref(1);
	const printZoom = ref(1);
	let observer;
	onMounted(() => {
		const fit = () => {
			const width = fitEl.value?.clientWidth || SHEET_WIDTH;
			zoom.value = Math.min(1, width / SHEET_WIDTH);
			const height = sheetEl.value ? sheetEl.value.getBoundingClientRect().height / zoom.value : 0;
			printZoom.value = height > PAGE_HEIGHT ? Math.floor((PAGE_HEIGHT / height) * 1000) / 1000 : 1;
		};
		fit();
		observer = new ResizeObserver(fit);
		observer.observe(fitEl.value);
		observer.observe(sheetEl.value);
	});
	onBeforeUnmount(() => observer?.disconnect());

	// Same QR text as the portal's sheet.
	const qrSrc = ref(null);
	watchEffect(async () => {
		const st = props.student;
		const options = { errorCorrectionLevel: "Q", margin: 2, width: 320 };
		const text = [
			`Name: ${st.name}`,
			`Roll: ${st.roll}`,
			`Student ID: ${st.student_id}`,
			`Exam: ${props.examName}`,
			`Class-Shift-Section: ${t.value.student?.class_shift_section ?? ""}`,
			`GPA: ${row.value.gpa}`,
			`Result: ${row.value.result_status}`,
		].join("\n");
		try {
			qrSrc.value = await QRCode.toDataURL(text, options);
		} catch {
			try {
				const compact = [`ID:${st.student_id ?? ""}`, `Roll:${st.roll ?? ""}`, `Exam:${props.examName}`, `GPA:${row.value.gpa ?? ""}`, `Result:${row.value.result_status ?? ""}`].join("|");
				qrSrc.value = await QRCode.toDataURL(compact, { ...options, errorCorrectionLevel: "M" });
			} catch {
				qrSrc.value = null;
			}
		}
	});
</script>

<style scoped>
	.combined-fit {
		width: 100%;
	}
	@media print {
		.combined-sheet {
			zoom: var(--print-zoom, 1) !important;
		}
	}
	/* Laid out for a landscape A4 page (about 1060px wide inside the margins). */
	.combined-sheet {
		position: relative;
		width: 1060px;
		margin: 0 auto;
		padding: 12px 16px 6px;
		background: #fff;
		color: #000;
		font-family: Helvetica, Arial, sans-serif;
		font-size: 11px;
		line-height: 1.3;
		border: 4px solid #800000;
		outline: 1px solid #c4a45c;
		outline-offset: -8px;
		box-sizing: border-box;
	}
	.combined-sheet *,
	.combined-sheet *::before,
	.combined-sheet *::after {
		box-sizing: border-box;
	}
	.combined-sheet b,
	.bold {
		font-weight: 700;
	}
	.watermark {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 415px;
		height: 415px;
		object-fit: contain;
		transform: translate(-50%, -50%);
		opacity: 0.1;
		pointer-events: none;
		z-index: 2;
	}
	.cs-header {
		display: grid;
		grid-template-columns: 84px 1fr 84px 160px;
		align-items: start;
		gap: 10px;
	}
	.cs-logo img,
	.cs-photo img {
		display: block;
		width: 84px;
		height: 84px;
		object-fit: contain;
	}
	.cs-photo img {
		height: 98px;
		object-fit: cover;
	}
	.cs-institute {
		text-align: center;
	}
	.cs-name {
		font-size: 21px;
		font-weight: 700;
	}
	.cs-address {
		margin-top: 2px;
		font-size: 11px;
	}
	.cs-pill {
		display: inline-block;
		margin-top: 6px;
		padding: 4px 48px;
		border-radius: 5px;
		background: #6e6e6e;
		color: #fff;
		font-size: 13px;
		font-weight: 700;
		-webkit-print-color-adjust: exact;
		print-color-adjust: exact;
	}
	.cs-grades {
		width: 160px;
		border-collapse: collapse;
		font-size: 8px;
		text-align: center;
	}
	.cs-grades th,
	.cs-grades td {
		border: 1px solid #787878;
		padding: 0 2px;
	}
	.cs-info {
		display: grid;
		grid-template-columns: 330px 1fr;
		gap: 2px 20px;
		margin: 4px 0 6px;
		font-size: 12px;
	}
	.cs-bar {
		padding: 2px 6px;
		background: #6366f1;
		color: #fff;
		font-size: 9px;
		font-weight: 700;
		-webkit-print-color-adjust: exact;
		print-color-adjust: exact;
	}
	.cs-marks,
	.cs-table,
	.cs-box {
		width: 100%;
		border-collapse: collapse;
		text-align: center;
	}
	.cs-marks {
		font-size: 10.5px;
	}
	.cs-marks.wide {
		font-size: 9px;
	}
	.cs-marks.very-wide {
		font-size: 8px;
	}
	.cs-marks th,
	.cs-marks td,
	.cs-table th,
	.cs-table td {
		border: 1px solid #000;
		padding: 2px 3px;
		vertical-align: middle;
	}
	.cs-marks th,
	.cs-table th,
	.cs-grades th,
	.cs-box th {
		background: #e8e8f5;
		font-weight: 700;
		-webkit-print-color-adjust: exact;
		print-color-adjust: exact;
	}
	.cs-marks .subject-col {
		width: 165px;
		text-align: left;
	}
	.cs-marks.wide .subject-col {
		width: 135px;
	}
	.cs-marks.very-wide .subject-col {
		width: 112px;
	}
	.small-head {
		font-size: 0.8em;
	}
	.left {
		text-align: left;
	}
	.small {
		font-size: 0.9em;
	}
	.title {
		background: #e1ebfa;
	}
	.fill-yellow {
		background: #ffffcc;
	}
	.fill-total {
		background: #ffffe0;
	}
	.fill-blue {
		background: #f0f8ff;
	}
	.title,
	.fill-yellow,
	.fill-total,
	.fill-blue {
		-webkit-print-color-adjust: exact;
		print-color-adjust: exact;
	}
	.fail {
		color: #dc2626;
		font-weight: 700;
	}
	.cs-middle {
		display: grid;
		grid-template-columns: 72% 1fr;
		gap: 8px;
		margin-top: 4px;
	}
	.cs-table {
		font-size: 9px;
	}
	.cs-table tr.bold td {
		font-weight: 700;
	}
	.cs-bottom {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
		margin-top: 8px;
	}
	.cs-box {
		border: 1px solid #000;
		font-size: 10px;
		text-align: left;
	}
	.cs-box th {
		background: #dcdcdc;
		padding: 2px 4px;
		font-size: 11px;
	}
	.cs-box td {
		border: 1px solid #000;
		padding: 1px 4px;
		height: 16px;
	}
	.cs-box .tick {
		width: 45px;
	}
	.cs-box .co-mark {
		width: 98px;
	}
	.cs-strip {
		display: grid;
		grid-template-columns: 1fr 114px;
		gap: 8px;
		align-self: start;
		margin-top: 17px;
	}
	.cs-comments,
	.cs-qr {
		min-height: 140px;
		border: 1px solid #000;
		padding: 4px;
		font-size: 10px;
	}
	.cs-qr {
		border-width: 1.5px;
		text-align: center;
	}
	.cs-qr img {
		display: block;
		width: 96px;
		height: 96px;
		margin: 2px auto;
	}
	.qr-caption {
		font-size: 8px;
		color: #3c3c3c;
	}
	.qr-caption.dark {
		color: #000;
	}
	.cs-signatures {
		display: flex;
		justify-content: space-between;
		margin: 30px 24px 0;
	}
	.sig {
		width: 174px;
		padding-top: 3px;
		border-top: 1px solid #000;
		text-align: center;
		font-size: 12px;
		font-weight: 700;
	}
	.cs-footer {
		display: flex;
		justify-content: space-between;
		margin-top: 6px;
		color: #5a5a5a;
		font-size: 9px;
	}
</style>
