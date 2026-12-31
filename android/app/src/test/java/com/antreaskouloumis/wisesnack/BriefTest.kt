package com.antreaskouloumis.wisesnack

import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.LocalDate

class BriefTest {
    @Test fun theCircleStartsAgainEveryDay() {
        val today = LocalDate.of(2026, 12, 25)
        val brief = Brief.read("""{"day":"2026-12-25","done":true,"read":4,"circle":2}""")
        assertEquals(2, brief.steps(today))
        assertEquals(0, brief.steps(today.plusDays(1)))
    }
}
