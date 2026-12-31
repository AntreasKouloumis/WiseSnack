package com.antreaskouloumis.wisesnack

import org.json.JSONObject
import java.time.LocalDate

/** What the page left behind for the bubble: how far The Circle of one day came. Read, then write, then pass on. */
class Brief(private val day: String, private val circle: Int) {
    fun steps(date: LocalDate) = if (day == date.toString()) circle.coerceIn(0, 3) else 0

    companion object {
        fun read(text: String) = JSONObject(text).run { Brief(getString("day"), getInt("circle")) }
    }
}
